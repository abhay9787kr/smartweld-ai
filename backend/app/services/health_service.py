"""Health and readiness evaluation service."""

from datetime import datetime, timezone
from typing import Tuple

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database.session import check_database_connection
from app.schemas.health import LivenessResponse, ReadinessResponse


def get_liveness_status(settings: Settings) -> LivenessResponse:
    """Return process liveness status without external dependency checks."""
    return LivenessResponse(
        status="alive",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
    )


def get_readiness_status(db: Session, settings: Settings) -> Tuple[bool, ReadinessResponse]:
    """Evaluate readiness by verifying database connectivity."""
    is_connected, db_state = check_database_connection(db)
    payload = ReadinessResponse(
        status="ready" if is_connected else "not_ready",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        database="connected" if is_connected else "disconnected",
        timestamp=datetime.now(timezone.utc),
        detail=None if is_connected else f"Database connectivity check failed ({db_state}).",
    )
    return is_connected, payload
