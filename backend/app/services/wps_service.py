"""WPS-specific creation and thickness-range update validation."""

import uuid
from typing import Optional

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.wps import WPS
from app.schemas.wps import WPSCreate, WPSUpdate
from app.services.registry_service import (
    apply_partial_updates,
    commit_instance,
    ensure_unique_field,
    get_record_or_404,
)


def create_wps(db: Session, payload: WPSCreate) -> WPS:
    """Create a new WPS after verifying unique wps_code."""
    ensure_unique_field(db, WPS, WPS.wps_code, payload.wps_code, "wps_code")
    data = payload.model_dump()
    wps = WPS(**data)
    db.add(wps)
    return commit_instance(
        db,
        wps,
        conflict_message=f"WPS with wps_code '{payload.wps_code}' already exists.",
    )


def update_wps(db: Session, wps_id: uuid.UUID, payload: WPSUpdate) -> WPS:
    """Update WPS fields and verify merged thickness_max_mm >= thickness_min_mm."""
    wps = get_record_or_404(db, WPS, wps_id, "WPS")
    updates = payload.model_dump(exclude_unset=True)

    next_min: Optional[float] = updates.get("thickness_min_mm", wps.thickness_min_mm)
    next_max: Optional[float] = updates.get("thickness_max_mm", wps.thickness_max_mm)
    if next_min is not None and next_max is not None and next_max < next_min:
        raise AppError(
            message="thickness_max_mm must be greater than or equal to thickness_min_mm.",
            status_code=422,
            error_code="invalid_thickness_range",
        )

    apply_partial_updates(wps, updates)
    return commit_instance(db, wps)
