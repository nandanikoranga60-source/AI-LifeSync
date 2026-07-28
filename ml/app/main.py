"""FastAPI application entry point for the AI LifeSync ML microservice.

Feature routers (wellness-age estimator, habit-failure predictor, coach) are
registered here as each ML module is built.
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.routes import biological_age, health
from app.services import biological_age as biological_age_service

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load the Random-Forest artifact at startup rather than on first request.

    The artifact is ~15 MB and takes a second or two to unpickle. Deferring that
    to the first request would push it past the Node backend's request timeout,
    so the first user of the day would see a spurious failure. A missing artifact
    is logged and left to the endpoint to report as 503 -- the rest of the
    service must still start.
    """
    if biological_age_service.is_ready():
        logger.info("Biological-age model loaded")
    else:
        logger.warning(
            "Biological-age model not found; /biological-age will return 503 until "
            "`python -m app.pipelines.train_random_forest` has been run"
        )
    yield


app = FastAPI(
    lifespan=lifespan,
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
app.include_router(biological_age.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "ai-lifesync-ml", "docs": "/docs"}
