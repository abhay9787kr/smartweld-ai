"""Health and readiness probe endpoints."""

from fastapi import APIRouter, Depends, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database.session import get_db
from app.schemas.health import LivenessResponse, ReadinessResponse
from app.services.health_service import get_liveness_status, get_readiness_status

router = APIRouter(prefix="/health", tags=["Health"])


@router.get(
    "/live",
    response_model=LivenessResponse,
    status_code=status.HTTP_200_OK,
    summary="Application liveness check",
    description="Confirms that the FastAPI central server process is running.",
)
def health_live(settings: Settings = Depends(get_settings)) -> LivenessResponse:
    """Return liveness status for container orchestration and uptime checks."""
    return get_liveness_status(settings)


@router.get(
    "/ready",
    response_model=ReadinessResponse,
    status_code=status.HTTP_200_OK,
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ReadinessResponse,
            "description": "Database dependency is unavailable.",
        }
    },
    summary="Application readiness and database connectivity check",
    description="Verifies that the FastAPI server can communicate with PostgreSQL.",
)
def health_ready(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Response:
    """Return readiness status including PostgreSQL connectivity."""
    is_ready, payload = get_readiness_status(db=db, settings=settings)
    status_code = status.HTTP_200_OK if is_ready else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(
        status_code=status_code,
        content=payload.model_dump(mode="json"),
    )
