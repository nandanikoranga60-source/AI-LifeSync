"""Training pipeline for the NHANES Random-Forest mortality-risk model.

Predicts 5-year all-cause mortality from routine demographics, exam vitals and
the PhenoAge-style biomarker panel, using the linked NHANES + NDI mortality
files in ``ml/data/``. The calibrated risk is turned into a *biological age* at
inference time by comparing a person's risk score against the cohort mean at
their own age and converting the gap into years (see
:func:`build_clock_calibration` and ``app/services/biological_age.py``).

Run from the ``ml/`` directory:

    ./.venv/Scripts/python.exe -m app.pipelines.train_random_forest

Outputs ``models/random_forest.pkl``.

Two data hazards drive the design of this pipeline
--------------------------------------------------

1. **SEQN is not a unique key.** ``SEQN`` is only unique *within* a survey
   cycle and collides across cycles; the pooled files reuse it. Every merge here
   uses ``SEQN_new``, and :func:`load_and_merge` asserts uniqueness before
   joining so a regression in the upstream extract fails loudly.

2. **Survey era leaks the outcome.** ``SDDSRVYR`` determines how long a
   participant was followed for death: NHANES III (era -1) has ~31 years of
   follow-up and a 44% crude death rate, while era 10 has ~3 years and 2.5%.
   Anything that encodes the era therefore predicts mortality without carrying
   any biological signal. Era leaks through three channels, all closed below:

   * *The label itself* — raw ``MORTSTAT`` is an era proxy. We instead use a
     fixed 60-month horizon and keep only eras whose follow-up actually reaches
     it (:func:`build_target`), which flattens the event rate to 5.5-7.7%
     across all retained eras.
   * *Era-partial features* — several biomarkers exist in only some cycles
     (``LBXCRP`` in eras -1..6, ``LBXHSCRP`` in 9..10, ``LBXGLU`` mostly in
     era -1). Their *missingness pattern* is a perfect era fingerprint, so they
     are excluded and :func:`assert_no_leakage` re-checks the survivors.
   * *Imputation indicators* — for the same reason the imputer runs with
     ``add_indicator=False``. A missing-value flag would hand the model back
     the era signal we just removed.

   Design/administrative columns (survey weights, PSU/strata, follow-up time,
   cause of death) are blocked outright by :data:`LEAKY_PATTERNS`.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    roc_auc_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline

# --- Paths (resolved relative to the ml/ project root) --------------------------
ML_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ML_ROOT / "data"
DEMOGRAPHICS_PATH = DATA_DIR / "demographics_clean.csv"
RESPONSE_PATH = DATA_DIR / "response_clean.csv"
MORTALITY_PATH = DATA_DIR / "mortality_clean.csv"
MODEL_PATH = ML_ROOT / "models" / "random_forest.pkl"

# The one true join key. SEQN alone collides across survey cycles.
JOIN_KEY = "SEQN_new"

# --- Target definition ----------------------------------------------------------
# 5-year all-cause mortality. 60 months keeps all nine follow-up-complete eras
# (61k participants, 4.2k deaths); 120 months would drop three eras and 17k rows.
HORIZON_MONTHS = 60
# An era is usable only if essentially all of its survivors were actually observed
# to the horizon. Below this, "alive" is unobservable and the horizon filter would
# retain only deaths -- which is how eras 9/10 reach a 64-100% event rate.
ERA_COMPLETENESS = 0.95
# NHANES top-codes age differently per era (90 in NHANES III, 85 later), so the
# upper bound is itself an era tell. Cap below both.
AGE_MIN, AGE_MAX = 20, 84

# --- Biological-age clock -------------------------------------------------------
# Reported biological age is clamped to this range. It is deliberately wider than
# the training age range: a biological age is an index, and pinning a very
# healthy 52-year-old at the training floor of 20 would be an artefact.
BIO_AGE_MIN, BIO_AGE_MAX = 18.0, 100.0
# The age-score slope is measured over this band. Below ~40 mortality barely
# varies with age, so the local slope there is too noisy to divide by.
SLOPE_FIT_AGE_MIN, SLOPE_FIT_AGE_MAX = 40, 80
PROBA_EPS = 1e-6

# --- Features -------------------------------------------------------------------
# Chosen for uniform coverage across every retained era (~0.85-0.93 each, spread
# <= 0.08). Ordering is the contract with inference: build rows in this order.
FEATURES: list[str] = [
    # demographics
    "RIDAGEYR",   # age in years
    "RIAGENDR",   # sex (1 = male, 2 = female)
    "INDFMPIR",   # family income-to-poverty ratio
    # exam / vitals
    "BMXBMI",     # body mass index
    "BMXWAIST",   # waist circumference (cm)
    "VNAVEBPXSY", # averaged systolic BP (mmHg)
    "BPXPLS",     # resting pulse (bpm)
    # PhenoAge biomarker panel
    "LBXSAL",     # serum albumin (g/dL)
    "LBXSCR",     # serum creatinine (mg/dL)
    "LBXSGL",     # serum glucose (mg/dL)
    "LBXSAPSI",   # alkaline phosphatase (U/L)
    "LBXLYPCT",   # lymphocyte percent
    "LBXMCVSI",   # mean corpuscular volume (fL)
    "LBXRDW",     # red cell distribution width (%)
    "LBXWBCSI",   # white blood cell count (1000 cells/uL)
    # additional routine chemistry
    "LBXGH",      # glycohemoglobin / HbA1c (%)
    "LBXTC",      # total cholesterol (mg/dL)
    "LBDHDD",     # HDL cholesterol (mg/dL)
    "LBXSUA",     # uric acid (mg/dL)
    "LBXHGB",     # hemoglobin (g/dL)
    "VNEGFR",     # estimated glomerular filtration rate
]

# Human-readable labels, surfaced by the API so clients need not hardcode NHANES
# variable names.
FEATURE_LABELS: dict[str, str] = {
    "RIDAGEYR": "Age (years)",
    "RIAGENDR": "Sex (1 = male, 2 = female)",
    "INDFMPIR": "Income-to-poverty ratio",
    "BMXBMI": "Body mass index",
    "BMXWAIST": "Waist circumference (cm)",
    "VNAVEBPXSY": "Systolic blood pressure (mmHg)",
    "BPXPLS": "Resting pulse (bpm)",
    "LBXSAL": "Serum albumin (g/dL)",
    "LBXSCR": "Serum creatinine (mg/dL)",
    "LBXSGL": "Serum glucose (mg/dL)",
    "LBXSAPSI": "Alkaline phosphatase (U/L)",
    "LBXLYPCT": "Lymphocyte percent (%)",
    "LBXMCVSI": "Mean corpuscular volume (fL)",
    "LBXRDW": "Red cell distribution width (%)",
    "LBXWBCSI": "White blood cell count (1000 cells/uL)",
    "LBXGH": "Glycohemoglobin / HbA1c (%)",
    "LBXTC": "Total cholesterol (mg/dL)",
    "LBDHDD": "HDL cholesterol (mg/dL)",
    "LBXSUA": "Uric acid (mg/dL)",
    "LBXHGB": "Hemoglobin (g/dL)",
    "VNEGFR": "Estimated GFR (mL/min/1.73m2)",
}

# Only age and sex are required at inference; the rest are median-imputed by the
# same imputer the model was fitted with.
REQUIRED_FEATURES: list[str] = ["RIDAGEYR", "RIAGENDR"]

# Columns that may never become features. Matched as prefixes against the merged
# frame; see assert_no_leakage.
LEAKY_PATTERNS: tuple[str, ...] = (
    # identifiers
    "SEQN",
    # survey design: era, weights, replicate weights, PSU/strata, phase
    "SDDSRVYR", "SDMV", "SDP", "SDJ", "WTINT", "WTMEC", "WTIREP", "WTMREP",
    "WTSAF", "WTSOG",
    # outcome and anything downstream of it
    "MORTSTAT", "ELIGSTAT", "PERMTH", "UCOD_LEADING", "DIABETES", "HYPERTEN",
    "VNELIGSTAT", "VNMORTSTAT", "VNUCOD", "VNDIABETES", "VNHYPERTEN",
    # era-partial biomarkers: present in only some cycles, so their missingness
    # pattern reconstructs SDDSRVYR
    "LBXCRP", "LBXHSCRP", "LBXGLU", "VNLBAVEBPXDI",
)

# A feature whose per-era coverage swings more than this is era-partial.
MAX_ERA_COVERAGE_SPREAD = 0.35

RANDOM_STATE = 42


# --- Data loading ---------------------------------------------------------------
def load_and_merge() -> pd.DataFrame:
    """Join demographics, exam/lab responses and mortality follow-up on SEQN_new.

    Asserts the key is unique in every source. ``SDDSRVYR`` is carried from the
    mortality file only -- it is never a feature, but the target builder and the
    leakage audit both need it.
    """
    for path in (DEMOGRAPHICS_PATH, RESPONSE_PATH, MORTALITY_PATH):
        if not path.exists():
            raise SystemExit(f"Dataset not found: {path}")

    demo_cols = {JOIN_KEY, *FEATURES}
    resp_cols = {JOIN_KEY, *FEATURES}

    demo = pd.read_csv(DEMOGRAPHICS_PATH, usecols=lambda c: c in demo_cols)
    resp = pd.read_csv(RESPONSE_PATH, usecols=lambda c: c in resp_cols)
    mort = pd.read_csv(
        MORTALITY_PATH,
        usecols=[JOIN_KEY, "SDDSRVYR", "ELIGSTAT", "MORTSTAT", "PERMTH_INT"],
    )

    for name, frame in (("demographics", demo), ("response", resp), ("mortality", mort)):
        if not frame[JOIN_KEY].is_unique:
            raise ValueError(
                f"{JOIN_KEY} is not unique in {name} ({frame[JOIN_KEY].duplicated().sum()} "
                "duplicates). The merge key assumption is broken -- stop and re-extract."
            )

    # Overlapping feature columns would collide; each feature lives in exactly one
    # source, so assert that rather than silently suffixing.
    overlap = (set(demo.columns) & set(resp.columns)) - {JOIN_KEY}
    if overlap:
        raise ValueError(f"Unexpected column overlap between sources: {sorted(overlap)}")

    df = mort.merge(demo, on=JOIN_KEY, how="inner").merge(resp, on=JOIN_KEY, how="left")
    print(
        f"Merged on {JOIN_KEY}: demographics={len(demo):,}  response={len(resp):,}  "
        f"mortality={len(mort):,}  ->  {len(df):,} rows"
    )

    missing = [c for c in FEATURES if c not in df.columns]
    if missing:
        raise ValueError(f"Features absent from the merged frame: {missing}")
    return df


def build_target(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """Derive an era-invariant 5-year mortality label.

    Restricts to mortality-eligible adults, drops eras whose follow-up does not
    reach the horizon, then labels 1 for death within the horizon and 0 for
    confirmed survival past it. Participants censored before the horizon are
    dropped -- keeping them would make "alive" mean "surveyed recently".
    """
    df = df[
        (df["ELIGSTAT"] == 1)
        & df["MORTSTAT"].notna()
        & df["PERMTH_INT"].notna()
        & df["RIDAGEYR"].between(AGE_MIN, AGE_MAX)
    ].copy()
    print(f"Mortality-eligible adults {AGE_MIN}-{AGE_MAX}: {len(df):,}")

    survivors = df[df["MORTSTAT"] == 0]
    observed = survivors.groupby("SDDSRVYR")["PERMTH_INT"].apply(
        lambda s: (s >= HORIZON_MONTHS).mean()
    )
    complete_eras = observed[observed >= ERA_COMPLETENESS].index.tolist()
    dropped = sorted(set(observed.index) - set(complete_eras))
    print(f"Follow-up complete at {HORIZON_MONTHS}m for eras {complete_eras}")
    if dropped:
        detail = ", ".join(f"era {int(e)}={observed[e]:.1%}" for e in dropped)
        print(f"  dropped {[int(e) for e in dropped]} -- survivors observed to horizon: {detail}")
    df = df[df["SDDSRVYR"].isin(complete_eras)]

    died = (df["MORTSTAT"] == 1) & (df["PERMTH_INT"] <= HORIZON_MONTHS)
    keep = died | (df["PERMTH_INT"] >= HORIZON_MONTHS)
    df, y = df[keep].copy(), died[keep].astype(int)

    rates = df.assign(_y=y).groupby("SDDSRVYR")["_y"].agg(["size", "mean"])
    print(f"Cohort: {len(df):,} rows, {int(y.sum()):,} deaths ({y.mean():.2%})")
    print("Event rate by era (flat => the label no longer encodes era):")
    for era, row in rates.iterrows():
        print(f"  era {int(era):>3}: n={int(row['size']):>6,}  rate={row['mean']:.2%}")
    return df, y


def assert_no_leakage(df: pd.DataFrame) -> None:
    """Fail the run if any feature is blocklisted or era-partial."""
    blocked = [f for f in FEATURES if any(f.startswith(p) for p in LEAKY_PATTERNS)]
    if blocked:
        raise ValueError(f"Blocklisted columns present in FEATURES: {blocked}")

    coverage = df.groupby("SDDSRVYR")[FEATURES].apply(lambda g: g.notna().mean())
    spread = (coverage.max() - coverage.min()).sort_values(ascending=False)
    offenders = spread[spread > MAX_ERA_COVERAGE_SPREAD]
    if not offenders.empty:
        raise ValueError(
            "Era-partial features detected (per-era coverage spread > "
            f"{MAX_ERA_COVERAGE_SPREAD}): {offenders.round(3).to_dict()}. "
            "Their missingness encodes the survey era -- drop them."
        )
    print(
        f"Leakage audit passed: {len(FEATURES)} features, max per-era coverage "
        f"spread {spread.iloc[0]:.3f} ({spread.index[0]})"
    )


# --- Training -------------------------------------------------------------------
def build_pipeline(**rf_kwargs) -> Pipeline:
    """Median imputation + Random Forest, serialized as one object.

    ``add_indicator=False`` is deliberate: missingness indicators would re-encode
    the survey era that the target definition just removed.
    """
    # No class_weight: re-weighting to a balanced prior inflates predicted
    # probabilities away from the true 6.9% base rate (it pushed the top decile
    # to 0.76 against an observed 0.36). The endpoint reports an absolute risk,
    # so leave the prior intact and calibrate explicitly instead.
    params = {
        "n_estimators": 500,
        "min_samples_leaf": 5,
        "max_features": "sqrt",
        "n_jobs": -1,
        "random_state": RANDOM_STATE,
    }
    params.update(rf_kwargs)
    return Pipeline(
        [
            ("impute", SimpleImputer(strategy="median", add_indicator=False)),
            ("rf", RandomForestClassifier(**params)),
        ]
    )


def tune_and_fit(
    X_train: pd.DataFrame, y_train: pd.Series
) -> tuple[CalibratedClassifierCV, dict]:
    """Small grid search on ROC-AUC, then refit the best configuration."""
    grid = {
        "rf__min_samples_leaf": [5, 20, 50],
        "rf__max_features": ["sqrt", 0.5],
    }
    search = GridSearchCV(
        build_pipeline(n_estimators=300),
        grid,
        scoring="roc_auc",
        cv=StratifiedKFold(n_splits=3, shuffle=True, random_state=RANDOM_STATE),
        n_jobs=1,  # the forest itself is already parallel
        verbose=1,
    )
    search.fit(X_train, y_train)
    print(f"Best params: {search.best_params_}  (CV ROC-AUC {search.best_score_:.4f})")

    # Wrap the tuned forest in isotonic calibration. Raw RF votes are a ranking
    # score, not a probability; the endpoint publishes an absolute risk and the
    # clock is calibrated on these values, so the predicted probability has to
    # mean what it says. Cross-fitted so the calibrator never sees the data its
    # base forest was fitted on.
    #
    # ensemble=False keeps one forest refitted on all of the training data
    # instead of retaining all five fold-models. The saved artifact drops from
    # ~178 MB to ~36 MB, which matters because the service loads it into memory
    # at first request.
    best = CalibratedClassifierCV(
        build_pipeline(
            min_samples_leaf=search.best_params_["rf__min_samples_leaf"],
            max_features=search.best_params_["rf__max_features"],
        ),
        method="isotonic",
        cv=5,
        ensemble=False,
    )
    best.fit(X_train, y_train)
    return best, {
        "best_params": {k.replace("rf__", ""): v for k, v in search.best_params_.items()},
        "cv_roc_auc": float(search.best_score_),
    }


def evaluate(
    model: CalibratedClassifierCV,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    era_test: pd.Series,
) -> dict:
    """Held-out metrics plus the per-era audit that would expose residual leakage."""
    proba = model.predict_proba(X_test)[:, 1]
    metrics = {
        "roc_auc": float(roc_auc_score(y_test, proba)),
        "pr_auc": float(average_precision_score(y_test, proba)),
        "brier": float(brier_score_loss(y_test, proba)),
        "base_rate": float(y_test.mean()),
        "n_test": int(len(y_test)),
    }
    print(
        f"\nHeld-out: ROC-AUC {metrics['roc_auc']:.4f}  PR-AUC {metrics['pr_auc']:.4f}  "
        f"Brier {metrics['brier']:.4f}  (base rate {metrics['base_rate']:.2%})"
    )

    print("Per-era held-out ROC-AUC (stable => no era shortcut):")
    per_era = {}
    for era_value in sorted(era_test.unique()):
        mask = (era_test == era_value).to_numpy()
        y_era = y_test.to_numpy()[mask]
        if len(np.unique(y_era)) < 2:
            continue
        auc = float(roc_auc_score(y_era, proba[mask]))
        per_era[int(era_value)] = auc
        print(f"  era {int(era_value):>3}: n={mask.sum():>6,}  AUC={auc:.4f}")
    metrics["roc_auc_by_era"] = per_era
    if per_era:
        metrics["roc_auc_era_spread"] = float(max(per_era.values()) - min(per_era.values()))

    print("Calibration by risk decile (predicted vs observed):")
    deciles = pd.qcut(proba, 10, labels=False, duplicates="drop")
    calib = pd.DataFrame({"p": proba, "y": y_test.to_numpy(), "d": deciles}).groupby("d").agg(
        predicted=("p", "mean"), observed=("y", "mean"), n=("y", "size")
    )
    for d, row in calib.iterrows():
        print(
            f"  decile {int(d):>2}: predicted={row['predicted']:.3f}  "
            f"observed={row['observed']:.3f}  n={int(row['n']):,}"
        )
    metrics["calibration"] = {
        "predicted": calib["predicted"].round(4).tolist(),
        "observed": calib["observed"].round(4).tolist(),
    }
    return metrics


def era_holdout_check(X: pd.DataFrame, y: pd.Series, era: pd.Series) -> dict:
    """Train on older eras, score the newest ones.

    A model leaning on era artefacts collapses here even when the random split
    looks healthy, so this is the sharper of the two generalization tests.
    """
    newest = sorted(era.unique())[-2:]
    train_mask = ~era.isin(newest)
    model = build_pipeline(n_estimators=300)
    model.fit(X[train_mask], y[train_mask])
    proba = model.predict_proba(X[~train_mask])[:, 1]
    auc = float(roc_auc_score(y[~train_mask], proba))
    print(
        f"\nEra-holdout: train on eras {sorted(era[train_mask].unique())} -> "
        f"test on {[int(e) for e in newest]}: ROC-AUC {auc:.4f} (n={int((~train_mask).sum()):,})"
    )
    return {"held_out_eras": [int(e) for e in newest], "roc_auc": auc}


def feature_importance(
    model: CalibratedClassifierCV, X_test: pd.DataFrame, y_test: pd.Series
) -> dict:
    """Permutation importance on the held-out split, ranked."""
    result = permutation_importance(
        model, X_test, y_test, scoring="roc_auc", n_repeats=5,
        random_state=RANDOM_STATE, n_jobs=1,
    )
    ranked = sorted(
        zip(FEATURES, result.importances_mean, result.importances_std),
        key=lambda t: t[1],
        reverse=True,
    )
    print("\nPermutation importance (drop in ROC-AUC):")
    for name, mean, std in ranked:
        print(f"  {FEATURE_LABELS[name]:<38} {mean:+.4f} +/- {std:.4f}")
    return {name: float(mean) for name, mean, _ in ranked}


def _mean_curve_by_age(values: np.ndarray, ages: np.ndarray, grid: np.ndarray) -> np.ndarray:
    """Isotonic-smoothed mean of ``values`` per integer age."""
    raw = np.array(
        [
            values[(ages >= a - 0.5) & (ages < a + 0.5)].mean()
            if ((ages >= a - 0.5) & (ages < a + 0.5)).any()
            else np.nan
            for a in grid
        ]
    )
    valid = ~np.isnan(raw)
    raw = np.interp(grid, grid[valid], raw[valid])
    return IsotonicRegression(increasing=True, out_of_bounds="clip").fit_transform(grid, raw)


def build_clock_calibration(
    model: CalibratedClassifierCV, X: pd.DataFrame, y: pd.Series
) -> tuple[dict, dict]:
    """Calibrate the risk score onto a biological-age scale.

    The obvious clock -- invert an age -> mean-risk curve, as ``train_wellness.py``
    does -- fails badly here: individual risks are far more dispersed than the
    per-age *means*, so 41% of the cohort falls off the ends of the curve and
    pins to the clamp bounds. Instead this compares each person against the mean
    score *at their own age* and converts the gap into years using the slope of
    the age-score curve:

        delta = (score - mean_score(age)) / d(mean_score)/d(age)

    E[delta | age] is 0 at every age by construction, so the clock is unbiased
    across the age range rather than only on average. The slope is measured over
    ages 40-80, where mortality actually varies with age; below ~40 the curve is
    nearly flat and its local slope is too noisy to divide by.
    """
    proba = model.predict_proba(X)[:, 1]
    ages = X["RIDAGEYR"].to_numpy()
    grid = np.arange(AGE_MIN, AGE_MAX + 1)

    # Work on the logit scale, where risk is close to linear in age (Gompertz).
    clipped = np.clip(proba, PROBA_EPS, 1 - PROBA_EPS)
    score = np.log(clipped / (1 - clipped))

    baseline_risk = _mean_curve_by_age(proba, ages, grid)
    mean_score = _mean_curve_by_age(score, ages, grid)

    fit_band = (grid >= SLOPE_FIT_AGE_MIN) & (grid <= SLOPE_FIT_AGE_MAX)
    slope = float(np.polyfit(grid[fit_band], mean_score[fit_band], 1)[0])
    years_per_score = 1.0 / slope

    delta = (score - np.interp(ages, grid, mean_score)) * years_per_score
    bio_age = np.clip(ages + delta, BIO_AGE_MIN, BIO_AGE_MAX)
    delta = bio_age - ages

    print(
        f"\nClock calibration: slope {slope:.4f} logit/year "
        f"({years_per_score:.2f} years per unit score)"
    )
    print(f"  cohort risk: age {AGE_MIN} -> {baseline_risk[0]:.4f}, "
          f"age {AGE_MAX} -> {baseline_risk[-1]:.4f}")
    clamped = float(((bio_age <= BIO_AGE_MIN + 1e-3) | (bio_age >= BIO_AGE_MAX - 1e-3)).mean())
    print(f"  delta percentiles (1/25/50/75/99): "
          f"{np.percentile(delta, [1, 25, 50, 75, 99]).round(1)}   clamped {clamped:.2%}")

    print("  bias by chronological decade (should be ~0 everywhere):")
    bias = {}
    for lo in range(20, AGE_MAX + 1, 10):
        mask = (ages >= lo) & (ages < lo + 10)
        if mask.sum() < 50:
            continue
        b = float(bio_age[mask].mean() - ages[mask].mean())
        bias[f"{lo}-{lo + 9}"] = round(b, 2)
        print(f"    {lo}-{lo + 9}: n={mask.sum():>6,}  bias={b:+.2f}y  "
              f"delta_sd={delta[mask].std():.1f}")

    print("  observed 5y mortality by delta bucket (the clock should rank risk):")
    buckets = {}
    yv = y.to_numpy()
    for lo, hi in [(-99, -10), (-10, -3), (-3, 3), (3, 10), (10, 20), (20, 99)]:
        mask = (delta >= lo) & (delta < hi)
        if mask.sum() < 50:
            continue
        rate = float(yv[mask].mean())
        buckets[f"[{lo},{hi})"] = round(rate, 4)
        print(f"    delta [{lo:>3},{hi:>3}): n={mask.sum():>6,}  mortality={rate:.2%}")

    calibration = {
        "age_grid": grid.astype(float),
        "baseline_risk": baseline_risk.astype(float),
        "mean_score_curve": mean_score.astype(float),
        "years_per_score": years_per_score,
    }
    diagnostics = {
        "score_slope_per_year": slope,
        "years_per_score": years_per_score,
        "delta_clamped_fraction": clamped,
        "bias_by_decade": bias,
        "mortality_by_delta_bucket": buckets,
    }
    return calibration, diagnostics


def main() -> None:
    df = load_and_merge()
    df, y = build_target(df)
    assert_no_leakage(df)

    X = df[FEATURES].astype(float)
    era = df["SDDSRVYR"]

    X_train, X_test, y_train, y_test, _, era_test = train_test_split(
        X, y, era, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )
    print(f"\nTrain {len(X_train):,} / test {len(X_test):,}")

    model, tuning = tune_and_fit(X_train, y_train)
    metrics = evaluate(model, X_test, y_test, era_test)
    metrics["era_holdout"] = era_holdout_check(X, y, era)
    metrics["permutation_importance"] = feature_importance(model, X_test, y_test)

    calibration, clock_diagnostics = build_clock_calibration(model, X, y)
    metrics["clock"] = clock_diagnostics

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    artifact = {
        "model": model,
        "feature_names": FEATURES,
        "feature_labels": FEATURE_LABELS,
        "required_features": REQUIRED_FEATURES,
        "feature_medians": X_train.median().round(4).to_dict(),
        **calibration,
        "age_min": float(AGE_MIN),
        "age_max": float(AGE_MAX),
        "bio_age_min": BIO_AGE_MIN,
        "bio_age_max": BIO_AGE_MAX,
        "proba_eps": PROBA_EPS,
        "horizon_months": HORIZON_MONTHS,
        "metadata": {
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "dataset": "NHANES (demographics + exam/lab) linked to NDI mortality",
            "join_key": JOIN_KEY,
            "target": f"all-cause mortality within {HORIZON_MONTHS} months",
            "n_rows": int(len(df)),
            "n_events": int(y.sum()),
            "eras_used": sorted(int(e) for e in era.unique()),
            **tuning,
            **metrics,
        },
    }
    joblib.dump(artifact, MODEL_PATH, compress=3)
    print(f"\nSaved -> {MODEL_PATH} ({MODEL_PATH.stat().st_size / 1e6:.1f} MB)")
    print(json.dumps({k: v for k, v in artifact["metadata"].items()
                      if k not in ("permutation_importance", "calibration")}, indent=2))


if __name__ == "__main__":
    main()
