"""Health/liveness endpoints for the ML service."""
from __future__ import annotations

from fastapi import APIRouter

from app import __version__

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai-lifesync-ml", "version": __version__}
