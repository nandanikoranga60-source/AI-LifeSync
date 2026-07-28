"""Inference service for the Random-Forest biological-age model.

Loads ``models/random_forest.pkl`` once, lazily, on the first request and keeps
it in module state. Converts a caller's biomarkers into a calibrated mortality
risk, then inverts the cohort age-risk curve to express that risk as an age.
"""
from __future__ import annotations

import threading
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from app.core.config import settings
from app.schemas.biological_age import (
    FIELD_TO_NHANES,
    BiologicalAgeRequest,
    BiologicalAgeResponse,
)

ML_ROOT = Path(__file__).resolve().parents[2]

# A delta inside this many years of zero reads as "on track" rather than a
# meaningful gap -- the clock is not precise enough to call one year a signal.
ON_TRACK_YEARS = 1.5

_load_lock = threading.Lock()


class ModelNotAvailable(RuntimeError):
    """Raised when the artifact is missing, so the route can answer 503."""


def _resolve_model_path() -> Path:
    path = Path(settings.random_forest_path)
    return path if path.is_absolute() else ML_ROOT / path


@lru_cache(maxsize=1)
def _load_artifact() -> dict:
    path = _resolve_model_path()
    if not path.exists():
        raise ModelNotAvailable(
            f"Model artifact not found at {path}. Train it first: "
            "python -m app.pipelines.train_random_forest"
        )
    return joblib.load(path)


def load_model() -> dict:
    """Thread-safe accessor for the cached artifact."""
    with _load_lock:
        return _load_artifact()


def is_ready() -> bool:
    try:
        load_model()
        return True
    except ModelNotAvailable:
        return False


def _build_feature_row(payload: BiologicalAgeRequest, features: list[str]) -> tuple[pd.DataFrame, list[str]]:
    """Map the request onto the trained feature order.

    Omitted biomarkers stay NaN and are filled by the artifact's own imputer, so
    inference uses exactly the medians the model was fitted with. Returns the
    single-row frame and the names that were left to imputation.
    """
    values: dict[str, float] = {
        "RIDAGEYR": float(payload.age),
        "RIAGENDR": 1.0 if payload.sex == "male" else 2.0,
    }
    for field, nhanes in FIELD_TO_NHANES.items():
        supplied = getattr(payload, field, None)
        if supplied is not None:
            values[nhanes] = float(supplied)

    imputed = [f for f in features if f not in values]
    row = pd.DataFrame([[values.get(f, np.nan) for f in features]], columns=features)
    return row, imputed


def estimate(payload: BiologicalAgeRequest) -> BiologicalAgeResponse:
    artifact = load_model()
    features: list[str] = artifact["feature_names"]

    row, imputed = _build_feature_row(payload, features)
    risk = float(artifact["model"].predict_proba(row)[0, 1])

    age_grid = np.asarray(artifact["age_grid"], dtype=float)
    mean_score = np.asarray(artifact["mean_score_curve"], dtype=float)
    baseline = np.asarray(artifact["baseline_risk"], dtype=float)
    chronological = float(payload.age)

    # Same formula the pipeline calibrated on: how far this person's risk score
    # sits from the cohort mean at their own age, converted to years. Comparing
    # within-age is what keeps the clock unbiased across the age range.
    eps = float(artifact["proba_eps"])
    clipped = min(max(risk, eps), 1 - eps)
    score = np.log(clipped / (1 - clipped))
    expected = float(np.interp(chronological, age_grid, mean_score))
    delta = (score - expected) * float(artifact["years_per_score"])

    biological_age = float(
        np.clip(
            chronological + delta,
            float(artifact["bio_age_min"]),
            float(artifact["bio_age_max"]),
        )
    )
    delta = biological_age - chronological
    cohort_risk = float(np.interp(chronological, age_grid, baseline))

    if delta < -ON_TRACK_YEARS:
        band = "younger"
    elif delta > ON_TRACK_YEARS:
        band = "older"
    else:
        band = "on_track"

    return BiologicalAgeResponse(
        biological_age=round(biological_age, 1),
        chronological_age=round(chronological, 1),
        age_delta=round(delta, 1),
        mortality_risk=round(risk, 5),
        horizon_months=int(artifact["horizon_months"]),
        cohort_risk_at_age=round(cohort_risk, 5),
        band=band,
        imputed_features=imputed,
        model_trained_at=artifact["metadata"]["trained_at"],
    )


def model_info() -> dict:
    """Metadata for the model-info endpoint."""
    artifact = load_model()
    meta = artifact["metadata"]
    importance = meta.get("permutation_importance", {})
    top = dict(sorted(importance.items(), key=lambda kv: kv[1], reverse=True)[:8])
    return {
        "loaded": True,
        "trained_at": meta["trained_at"],
        "dataset": meta["dataset"],
        "target": meta["target"],
        "horizon_months": int(artifact["horizon_months"]),
        "n_rows": int(meta["n_rows"]),
        "n_events": int(meta["n_events"]),
        "roc_auc": float(meta["roc_auc"]),
        "pr_auc": float(meta["pr_auc"]),
        "brier": float(meta["brier"]),
        "age_range": [float(artifact["age_min"]), float(artifact["age_max"])],
        "accepted_fields": {
            "age": "Age (years)",
            "sex": "male or female",
            **{
                field: artifact["feature_labels"].get(nhanes, nhanes)
                for field, nhanes in FIELD_TO_NHANES.items()
            },
        },
        "top_features": {
            artifact["feature_labels"].get(k, k): round(float(v), 5)
            for k, v in top.items()
        },
    }
