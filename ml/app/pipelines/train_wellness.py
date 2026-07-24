"""Training pipeline for the data-driven Wellness-Age estimator.

Trains a gradient-boosted classifier to predict cardiovascular disease from the
lifestyle/biomarker features that overlap the app's onboarding form, using the
public "Cardiovascular Disease dataset" (70k patients). The classifier's risk is
turned into a *wellness age* at inference time by comparing a person's predicted
risk against the population's average risk at each chronological age (see
``app/services/wellness.py``).

Run from the ``ml/`` directory:

    ./.venv/Scripts/python.exe -m app.pipelines.train_wellness

Outputs a joblib artifact to ``models/artifacts/wellness_age.joblib`` containing
the fitted model, the age->baseline-risk curve, the feature order, and metadata.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import mean_absolute_error, roc_auc_score
from sklearn.model_selection import train_test_split
import joblib

# --- Paths (resolved relative to the ml/ project root) --------------------------
ML_ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ML_ROOT / "data" / "cardio_train.csv"
ARTIFACT_DIR = ML_ROOT / "models" / "artifacts"
ARTIFACT_PATH = ARTIFACT_DIR / "wellness_age.joblib"

# Feature order the model is trained on — inference MUST build its row in this order.
FEATURES = [
    "age_years",
    "bmi",
    "ap_hi",
    "ap_lo",
    "cholesterol",
    "gluc",
    "smoke",
    "alco",
    "active",
]
TARGET = "cardio"

# Ages covered by the cohort risk curve. The raw dataset spans ~30–65y; we build
# the baseline curve only where we have enough support, then clamp at inference.
AGE_MIN, AGE_MAX = 30, 65


def load_and_clean(path: Path) -> pd.DataFrame:
    """Load the semicolon-separated CSV and drop physiologically implausible rows.

    The raw dataset has data-entry noise (negative/huge blood pressures, swapped
    systolic/diastolic, extreme heights/weights). We filter to sane ranges so the
    model and the risk curve are not distorted by obvious errors.
    """
    df = pd.read_csv(path, sep=";")
    n_raw = len(df)

    df["age_years"] = df["age"] / 365.25
    df["bmi"] = df["weight"] / (df["height"] / 100.0) ** 2

    mask = (
        df["ap_hi"].between(90, 200)
        & df["ap_lo"].between(50, 130)
        & (df["ap_hi"] > df["ap_lo"])
        & df["height"].between(130, 210)
        & df["weight"].between(40, 180)
        & df["bmi"].between(15, 50)
        & df["age_years"].between(29, 66)
    )
    df = df.loc[mask].copy()
    print(f"Loaded {n_raw:,} rows -> {len(df):,} after cleaning "
          f"({n_raw - len(df):,} dropped, {100 * (n_raw - len(df)) / n_raw:.1f}%)")
    return df


def train_model(df: pd.DataFrame) -> tuple[HistGradientBoostingClassifier, dict]:
    """Fit the classifier and return it with held-out evaluation metrics."""
    X = df[FEATURES].to_numpy(dtype=float)
    y = df[TARGET].to_numpy(dtype=int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = HistGradientBoostingClassifier(
        max_iter=400,
        learning_rate=0.05,
        max_depth=4,
        l2_regularization=1.0,
        early_stopping=True,
        validation_fraction=0.1,
        random_state=42,
    )
    model.fit(X_train, y_train)

    proba_test = model.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_test, proba_test)
    acc = ((proba_test >= 0.5).astype(int) == y_test).mean()
    print(f"Held-out ROC-AUC: {auc:.4f}   accuracy@0.5: {acc:.4f}")

    metrics = {"roc_auc": float(auc), "accuracy": float(acc), "n_test": int(len(y_test))}
    return model, metrics


def build_age_risk_curve(
    model: HistGradientBoostingClassifier, df: pd.DataFrame
) -> tuple[np.ndarray, np.ndarray, float]:
    """Build a monotonic age -> average-predicted-risk curve (the cohort clock).

    For each integer age we take the mean predicted risk of everyone at that age,
    then fit an isotonic (non-decreasing) regression so the curve can be inverted
    to a wellness age. Also reports the age<->risk MAE of a naive risk-only clock
    as a sanity signal.
    """
    proba_all = model.predict_proba(df[FEATURES].to_numpy(dtype=float))[:, 1]
    ages = df["age_years"].to_numpy()

    grid = np.arange(AGE_MIN, AGE_MAX + 1)
    raw_risk = np.array([
        proba_all[(ages >= a - 0.5) & (ages < a + 0.5)].mean() if
        ((ages >= a - 0.5) & (ages < a + 0.5)).any() else np.nan
        for a in grid
    ])
    # Fill any empty age bins by interpolation before isotonic smoothing.
    valid = ~np.isnan(raw_risk)
    raw_risk = np.interp(grid, grid[valid], raw_risk[valid])

    iso = IsotonicRegression(increasing=True, out_of_bounds="clip")
    baseline_risk = iso.fit_transform(grid, raw_risk)

    # Sanity: invert the curve to age for everyone and measure MAE vs real age.
    matched = np.interp(proba_all, baseline_risk, grid)
    mae = mean_absolute_error(np.clip(ages, AGE_MIN, AGE_MAX), matched)
    print(f"Cohort clock age MAE (risk-matched vs actual): {mae:.2f} years")
    print(f"Baseline risk curve: age {AGE_MIN}->{baseline_risk[0]:.3f}  "
          f"age {AGE_MAX}->{baseline_risk[-1]:.3f}")

    return grid.astype(float), baseline_risk.astype(float), float(mae)


def main() -> None:
    if not DATA_PATH.exists():
        raise SystemExit(
            f"Dataset not found at {DATA_PATH}. Download cardio_train.csv into ml/data/ first."
        )

    df = load_and_clean(DATA_PATH)
    model, metrics = train_model(df)
    age_grid, baseline_risk, clock_mae = build_age_risk_curve(model, df)

    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    artifact = {
        "model": model,
        "feature_names": FEATURES,
        "age_grid": age_grid,
        "baseline_risk": baseline_risk,
        "age_min": float(AGE_MIN),
        "age_max": float(AGE_MAX),
        "metadata": {
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "dataset": "cardiovascular-disease-70k (Kaggle/sulianova mirror)",
            "n_clean": int(len(df)),
            "clock_mae_years": clock_mae,
            **metrics,
        },
    }
    joblib.dump(artifact, ARTIFACT_PATH)
    print(f"\nSaved artifact -> {ARTIFACT_PATH}")
    print(json.dumps(artifact["metadata"], indent=2))


if __name__ == "__main__":
    main()
