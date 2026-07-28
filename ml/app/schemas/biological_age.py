"""Request/response models for the biological-age endpoint.

Callers use readable field names; :data:`FIELD_TO_NHANES` maps them onto the
NHANES variable codes the model was trained on. Only age and sex are required —
every biomarker is optional and is median-imputed by the fitted imputer when
omitted, so the Node backend can send whatever the user has actually logged.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

# Readable request field -> NHANES feature name in the trained artifact.
FIELD_TO_NHANES: dict[str, str] = {
    "income_poverty_ratio": "INDFMPIR",
    "bmi": "BMXBMI",
    "waist_cm": "BMXWAIST",
    "systolic_bp": "VNAVEBPXSY",
    "pulse_bpm": "BPXPLS",
    "albumin_g_dl": "LBXSAL",
    "creatinine_mg_dl": "LBXSCR",
    "glucose_mg_dl": "LBXSGL",
    "alkaline_phosphatase_u_l": "LBXSAPSI",
    "lymphocyte_pct": "LBXLYPCT",
    "mcv_fl": "LBXMCVSI",
    "rdw_pct": "LBXRDW",
    "wbc_1000_ul": "LBXWBCSI",
    "hba1c_pct": "LBXGH",
    "total_cholesterol_mg_dl": "LBXTC",
    "hdl_mg_dl": "LBDHDD",
    "uric_acid_mg_dl": "LBXSUA",
    "hemoglobin_g_dl": "LBXHGB",
    "egfr": "VNEGFR",
}


class BiologicalAgeRequest(BaseModel):
    """Everything below the two required fields may be omitted."""

    age: float = Field(..., ge=20, le=84, description="Chronological age in years")
    sex: Literal["male", "female"]

    income_poverty_ratio: float | None = Field(None, ge=0, le=5)
    bmi: float | None = Field(None, ge=10, le=70)
    waist_cm: float | None = Field(None, ge=50, le=200)
    systolic_bp: float | None = Field(None, ge=70, le=250)
    pulse_bpm: float | None = Field(None, ge=30, le=200)
    albumin_g_dl: float | None = Field(None, ge=1, le=6)
    creatinine_mg_dl: float | None = Field(None, ge=0.1, le=20)
    glucose_mg_dl: float | None = Field(None, ge=30, le=600)
    alkaline_phosphatase_u_l: float | None = Field(None, ge=5, le=1000)
    lymphocyte_pct: float | None = Field(None, ge=0, le=100)
    mcv_fl: float | None = Field(None, ge=50, le=130)
    rdw_pct: float | None = Field(None, ge=8, le=30)
    wbc_1000_ul: float | None = Field(None, ge=0.5, le=100)
    hba1c_pct: float | None = Field(None, ge=3, le=20)
    total_cholesterol_mg_dl: float | None = Field(None, ge=50, le=500)
    hdl_mg_dl: float | None = Field(None, ge=5, le=200)
    uric_acid_mg_dl: float | None = Field(None, ge=0.5, le=20)
    hemoglobin_g_dl: float | None = Field(None, ge=3, le=25)
    egfr: float | None = Field(None, ge=1, le=200)

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "age": 52,
                    "sex": "male",
                    "bmi": 29.4,
                    "systolic_bp": 138,
                    "pulse_bpm": 74,
                    "albumin_g_dl": 4.2,
                    "creatinine_mg_dl": 1.0,
                    "glucose_mg_dl": 104,
                    "lymphocyte_pct": 28.5,
                    "rdw_pct": 13.4,
                    "hba1c_pct": 5.7,
                }
            ]
        }
    }


class BiologicalAgeResponse(BaseModel):
    biological_age: float = Field(..., description="Risk-matched age in years")
    chronological_age: float
    age_delta: float = Field(
        ..., description="biological_age - chronological_age; negative is favourable"
    )
    mortality_risk: float = Field(
        ..., description="Predicted all-cause mortality probability over the horizon"
    )
    horizon_months: int
    cohort_risk_at_age: float = Field(
        ..., description="Average cohort risk at the caller's chronological age"
    )
    band: Literal["younger", "on_track", "older"]
    imputed_features: list[str] = Field(
        ..., description="Features not supplied, filled with the training median"
    )
    model_trained_at: str


class ModelInfoResponse(BaseModel):
    """Metadata and the accepted input list, so clients need not hardcode either."""

    loaded: bool
    trained_at: str
    dataset: str
    target: str
    horizon_months: int
    n_rows: int
    n_events: int
    roc_auc: float
    pr_auc: float
    brier: float
    age_range: list[float]
    accepted_fields: dict[str, str]
    top_features: dict[str, float]
