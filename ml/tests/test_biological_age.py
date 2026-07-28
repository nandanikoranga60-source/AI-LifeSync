"""Smoke tests for the biological-age endpoint and its leakage guards.

Tests that need the trained artifact are skipped when it is absent, so the suite
still runs on a clean checkout (``models/*.pkl`` is gitignored).

    ./.venv/Scripts/python.exe -m pytest tests -q
"""
from __future__ import annotations

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app
from app.pipelines import train_random_forest as pipeline
from app.schemas.biological_age import FIELD_TO_NHANES
from app.services import biological_age as service

client = TestClient(app)
AUTH = {"X-API-Key": settings.ml_api_key}

HEALTHY = {
    "age": 52, "sex": "male", "bmi": 23.0, "waist_cm": 84, "systolic_bp": 112,
    "pulse_bpm": 60, "albumin_g_dl": 4.6, "creatinine_mg_dl": 0.9,
    "glucose_mg_dl": 88, "alkaline_phosphatase_u_l": 62, "lymphocyte_pct": 33,
    "mcv_fl": 90, "rdw_pct": 12.4, "wbc_1000_ul": 5.5, "hba1c_pct": 5.2,
    "total_cholesterol_mg_dl": 175, "hdl_mg_dl": 65, "uric_acid_mg_dl": 4.8,
    "hemoglobin_g_dl": 14.8, "egfr": 95, "income_poverty_ratio": 4.0,
}
UNHEALTHY = HEALTHY | {
    "bmi": 36.5, "waist_cm": 124, "systolic_bp": 168, "pulse_bpm": 92,
    "albumin_g_dl": 3.4, "creatinine_mg_dl": 1.9, "glucose_mg_dl": 205,
    "alkaline_phosphatase_u_l": 145, "lymphocyte_pct": 15, "mcv_fl": 101,
    "rdw_pct": 16.8, "wbc_1000_ul": 10.5, "hba1c_pct": 9.1,
    "total_cholesterol_mg_dl": 255, "hdl_mg_dl": 31, "uric_acid_mg_dl": 8.6,
    "hemoglobin_g_dl": 11.2, "egfr": 42, "income_poverty_ratio": 0.7,
}

needs_model = pytest.mark.skipif(
    not service.is_ready(), reason="models/random_forest.pkl not trained yet"
)


# --- configuration guards (no artifact needed) ----------------------------------
def test_no_feature_is_blocklisted():
    """Survey design, follow-up time and outcome columns must never be features."""
    offenders = [
        f for f in pipeline.FEATURES
        if any(f.startswith(p) for p in pipeline.LEAKY_PATTERNS)
    ]
    assert offenders == []


def test_every_feature_is_reachable_from_the_api():
    """A feature the request cannot express would silently always be imputed."""
    exposed = set(FIELD_TO_NHANES.values()) | {"RIDAGEYR", "RIAGENDR"}
    assert set(pipeline.FEATURES) == exposed


def test_feature_labels_cover_every_feature():
    assert set(pipeline.FEATURE_LABELS) == set(pipeline.FEATURES)


def test_imputer_adds_no_missingness_indicator():
    """Indicators would re-encode the survey era the target definition removed."""
    assert pipeline.build_pipeline().named_steps["impute"].add_indicator is False


# --- endpoint behaviour ---------------------------------------------------------
def test_requires_api_key():
    assert client.post("/biological-age", json=HEALTHY).status_code == 401
    assert client.post(
        "/biological-age", json=HEALTHY, headers={"X-API-Key": "nope"}
    ).status_code == 401


@pytest.mark.parametrize(
    "payload",
    [
        {"age": 12, "sex": "male"},       # below the trained age range
        {"age": 40, "sex": "other"},      # unsupported sex
        {"age": 40, "sex": "male", "bmi": 500},  # implausible biomarker
        {"sex": "male"},                  # age is required
    ],
)
def test_rejects_invalid_payloads(payload):
    assert client.post("/biological-age", json=payload, headers=AUTH).status_code == 422


@needs_model
def test_age_and_sex_alone_are_enough():
    r = client.post("/biological-age", json={"age": 52, "sex": "male"}, headers=AUTH)
    assert r.status_code == 200
    body = r.json()
    # Everything except age/sex should be reported as imputed.
    assert len(body["imputed_features"]) == len(pipeline.FEATURES) - 2
    assert 0.0 <= body["mortality_risk"] <= 1.0


@needs_model
def test_healthy_profile_scores_younger_than_unhealthy():
    healthy = client.post("/biological-age", json=HEALTHY, headers=AUTH).json()
    unhealthy = client.post("/biological-age", json=UNHEALTHY, headers=AUTH).json()

    assert healthy["mortality_risk"] < unhealthy["mortality_risk"]
    assert healthy["biological_age"] < unhealthy["biological_age"]
    assert healthy["band"] == "younger"
    assert unhealthy["band"] == "older"
    assert healthy["imputed_features"] == []


@needs_model
def test_biological_age_does_not_pin_to_the_clamp_bounds():
    """The earlier mean-curve clock saturated 41% of the cohort; this must not."""
    artifact = service.load_model()
    lo, hi = float(artifact["bio_age_min"]), float(artifact["bio_age_max"])
    body = client.post("/biological-age", json=HEALTHY, headers=AUTH).json()
    assert lo < body["biological_age"] < hi


@needs_model
def test_risk_increases_with_age_for_a_fixed_profile():
    risks = [
        client.post("/biological-age", json=HEALTHY | {"age": a}, headers=AUTH)
        .json()["mortality_risk"]
        for a in (30, 45, 60, 75)
    ]
    assert risks == sorted(risks)


@needs_model
def test_service_matches_the_pipeline_formula():
    """Inference must reproduce the calibration the pipeline fitted."""
    artifact = service.load_model()
    body = client.post("/biological-age", json=HEALTHY, headers=AUTH).json()

    risk = body["mortality_risk"]
    eps = float(artifact["proba_eps"])
    clipped = min(max(risk, eps), 1 - eps)
    score = np.log(clipped / (1 - clipped))
    expected_score = np.interp(
        HEALTHY["age"], artifact["age_grid"], artifact["mean_score_curve"]
    )
    delta = (score - expected_score) * float(artifact["years_per_score"])
    expected_age = np.clip(
        HEALTHY["age"] + delta,
        float(artifact["bio_age_min"]),
        float(artifact["bio_age_max"]),
    )
    # The endpoint rounds to one decimal; risk is rounded to five.
    assert body["biological_age"] == pytest.approx(expected_age, abs=0.15)


@needs_model
def test_model_info_reports_metrics_and_inputs():
    body = client.get("/biological-age/model-info", headers=AUTH).json()
    assert body["loaded"] is True
    assert body["roc_auc"] > 0.8
    assert body["horizon_months"] == pipeline.HORIZON_MONTHS
    assert set(body["accepted_fields"]) == set(FIELD_TO_NHANES) | {"age", "sex"}
