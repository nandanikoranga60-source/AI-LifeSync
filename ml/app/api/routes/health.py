"""Health/liveness endpoints for the ML service."""
from __future__ import annotations

from fastapi import APIRouter

from app import __version__
from app.services import biological_age

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict[str, object]:
    """Liveness, plus whether the Random-Forest artifact is actually loaded.

    A process that is up but has no model answers every ``POST /biological-age``
    with 503, so reporting bare liveness here would show green next to a page
    that fails on every request. The flag is cheap -- the artifact is cached
    after the first load -- and callers that only check the HTTP status are
    unaffected.
    """
    return {
        "status": "ok",
        "service": "ai-lifesync-ml",
        "version": __version__,
        "biological_age_model_loaded": biological_age.is_ready(),
    }
