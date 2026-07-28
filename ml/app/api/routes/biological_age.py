"""Biological-age endpoints backed by the NHANES Random-Forest model.

Scope note: this is a standalone, biomarker-driven feature. It intentionally does
NOT implement ``POST /biological-age/score``, the batch contract that the Node
backend's unused ML seam expects (see ``server/src/infrastructure/ml/``). That
seam feeds a lifestyle projection engine whose what-if scenarios differ only in
habit fields this model does not consume, so serving it from here would return
near-identical scores for every scenario. ``ML_ENABLED`` stays ``false`` until a
lifestyle-feature model exists; the Node side keeps its rule-based scorer.
See ``ml/README.md`` for the full rationale.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import require_api_key
from app.schemas.biological_age import (
    BiologicalAgeRequest,
    BiologicalAgeResponse,
    ModelInfoResponse,
)
from app.services import biological_age as service

router = APIRouter(
    prefix="/biological-age",
    tags=["biological-age"],
    dependencies=[Depends(require_api_key)],
)


@router.post("", response_model=BiologicalAgeResponse)
async def estimate_biological_age(payload: BiologicalAgeRequest) -> BiologicalAgeResponse:
    """Estimate biological age and calibrated mortality risk from biomarkers."""
    try:
        return service.estimate(payload)
    except service.ModelNotAvailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.get("/model-info", response_model=ModelInfoResponse)
async def get_model_info() -> ModelInfoResponse:
    """Training metadata, held-out metrics, and the accepted input fields."""
    try:
        return ModelInfoResponse(**service.model_info())
    except service.ModelNotAvailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
