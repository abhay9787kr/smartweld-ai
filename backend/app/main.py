"""SmartWeld AI Central Office FastAPI application entrypoint."""

import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator, Dict, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.database.session import engine

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Manage application startup and clean shutdown resources."""
    settings: Settings = app.state.settings
    logger.info(
        "Starting SmartWeld AI backend service",
        extra={
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "environment": settings.ENVIRONMENT,
        },
    )
    yield
    engine.dispose()
    logger.info("SmartWeld AI backend service stopped and database pool disposed")


def create_app(custom_settings: Optional[Settings] = None) -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    settings = custom_settings or get_settings()
    configure_logging(settings.LOG_LEVEL)

    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Central Office Server API for SmartWeld AI (Team Vaidyax) — "
            "Phase 1 foundation providing health probes, database readiness, "
            "and modular extension points for welding workstations and AI inspection."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )
    app.state.settings = settings
    if custom_settings is not None:
        app.dependency_overrides[get_settings] = lambda: settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    @app.get("/", tags=["Root"], summary="Service metadata")
    def root() -> Dict[str, str]:
        """Return basic service discovery metadata."""
        return {
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "health_live": f"{settings.API_V1_PREFIX}/health/live",
            "health_ready": f"{settings.API_V1_PREFIX}/health/ready",
        }

    return app


app = create_app()
