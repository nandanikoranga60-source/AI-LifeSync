"""FastAPI application entry point for the AI LifeSync ML microservice.

Feature routers (wellness-age estimator, habit-failure predictor, coach) are
registered here as each ML module is built.
"""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.routes import health

app = FastAPI(
    title="AI LifeSync ML Service",
    version=__version__,
    description="Wellness-age estimation, habit-failure prediction, and NLP coaching.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4000"],  # Node backend
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "ai-lifesync-ml", "docs": "/docs"}
