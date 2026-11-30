"""Business logic and traceability validation for WeldJoint operations."""

import uuid
from typing import Dict, List, Optional, Set, Tuple

from fastapi import status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.enums import JointStatus, ShipStatus
from app.models.joint import WeldJoint
from app.models.machine import WeldingMachine
from app.models.mixins import utc_now
from app.models.ship import Ship
from app.models.station import WeldingStation
from app.models.welder import Welder
from app.models.wps import WPS
from app.schemas.joint import JointCreate, JointUpdate
from app.services.registry_service import (
    commit_instance,
    get_record_or_404,
    paginate_records,
)

ALLOWED_JOINT_TRANSITIONS: Dict[JointStatus, Set[JointStatus]] = {
    JointStatus.PLANNED: {JointStatus.PLANNED, JointStatus.IN_PROGRESS},
    JointStatus.IN_PROGRESS: {
        JointStatus.IN_PROGRESS,
        JointStatus.WELDED,
        JointStatus.PLANNED,
    },
    JointStatus.WELDED: {
        JointStatus.WELDED,
        JointStatus.AWAITING_INSPECTION,
        JointStatus.REWORK_REQUIRED,
    },
    JointStatus.AWAITING_INSPECTION: {
        JointStatus.AWAITING_INSPECTION,
        JointStatus.ACCEPTED,
        JointStatus.REWORK_REQUIRED,
        JointStatus.REJECTED,
    },
    JointStatus.REWORK_REQUIRED: {
        JointStatus.REWORK_REQUIRED,
        JointStatus.IN_PROGRESS,
    },
    JointStatus.ACCEPTED: {JointStatus.ACCEPTED},
    JointStatus.REJECTED: {JointStatus.REJECTED},
}


def _require_foreign_record(
    db: Session,
    model_cls,
    record_id: uuid.UUID,
    label: str,
):
    """Fetch a referenced entity or raise 422 invalid_reference."""
    record = db.get(model_cls, record_id)
    if record is None:
        raise AppError(
            message=f"Referenced {label} '{record_id}' does not exist.",
            status_code=422,
            error_code="invalid_reference",
        )
    return record


def _validate_joint_references(
    db: Session,
    ship_id: Optional[uuid.UUID] = None,
    wps_id: Optional[uuid.UUID] = None,
    station_id: Optional[uuid.UUID] = None,
    welder_id: Optional[uuid.UUID] = None,
    machine_id: Optional[uuid.UUID] = None,
) -> None:
    """Validate all foreign key references and ensure referenced assets are usable."""
    if ship_id is not None:
        ship = _require_foreign_record(db, Ship, ship_id, "ship")
        if ship.status == ShipStatus.ARCHIVED.value:
            raise AppError(
                message=f"Ship '{ship_id}' is archived and cannot accept joint assignments.",
                status_code=422,
                error_code="inactive_reference",
            )

    if wps_id is not None:
        wps = _require_foreign_record(db, WPS, wps_id, "WPS")
        if not wps.is_active:
            raise AppError(
                message=f"WPS '{wps_id}' is inactive and cannot be assigned.",
                status_code=422,
                error_code="inactive_reference",
            )

    if station_id is not None:
        station = _require_foreign_record(db, WeldingStation, station_id, "welding station")
        if not station.is_enabled:
            raise AppError(
                message=f"Welding station '{station_id}' is disabled.",
                status_code=422,
                error_code="inactive_reference",
            )

    if welder_id is not None:
        welder = _require_foreign_record(db, Welder, welder_id, "welder")
        if not welder.is_active:
            raise AppError(
                message=f"Welder '{welder_id}' is inactive.",
                status_code=422,
                error_code="inactive_reference",
            )

    if machine_id is not None:
        machine = _require_foreign_record(db, WeldingMachine, machine_id, "welding machine")
        if not machine.is_active:
            raise AppError(
                message=f"Welding machine '{machine_id}' is inactive.",
                status_code=422,
                error_code="inactive_reference",
            )


def create_joint(db: Session, payload: JointCreate) -> WeldJoint:
    """Validate references and create a new WeldJoint in PLANNED state."""
    _validate_joint_references(
        db,
        ship_id=payload.ship_id,
        wps_id=payload.wps_id,
        station_id=payload.station_id,
        welder_id=payload.welder_id,
        machine_id=payload.machine_id,
    )

    duplicate = db.scalar(
        select(WeldJoint)
        .where(
            WeldJoint.ship_id == payload.ship_id,
            WeldJoint.joint_code == payload.joint_code,
        )
        .limit(1)
    )
    if duplicate is not None:
        raise AppError(
            message=f"Joint code '{payload.joint_code}' already exists for ship '{payload.ship_id}'.",
            status_code=status.HTTP_409_CONFLICT,
            error_code="duplicate_code",
        )

    joint = WeldJoint(
        joint_code=payload.joint_code,
        ship_id=payload.ship_id,
        wps_id=payload.wps_id,
        station_id=payload.station_id,
        welder_id=payload.welder_id,
        machine_id=payload.machine_id,
        location=payload.location,
        notes=payload.notes,
        status=JointStatus.PLANNED.value,
    )
    db.add(joint)
    return commit_instance(
        db,
        joint,
        conflict_message=f"Joint code '{payload.joint_code}' already exists for ship '{payload.ship_id}'.",
    )


def list_joints(
    db: Session,
    limit: int,
    offset: int,
    ship_id: Optional[uuid.UUID] = None,
    joint_status: Optional[JointStatus] = None,
) -> Tuple[List[WeldJoint], int]:
    """List weld joints with pagination and optional ship/status filtering."""
    filters = []
    if ship_id is not None:
        filters.append(WeldJoint.ship_id == ship_id)
    if joint_status is not None:
        filters.append(WeldJoint.status == joint_status.value)

    return paginate_records(
        db,
        WeldJoint,
        limit=limit,
        offset=offset,
        filters=filters,
        order_by=WeldJoint.created_at.desc(),
    )


def update_joint(
    db: Session,
    joint_id: uuid.UUID,
    payload: JointUpdate,
) -> WeldJoint:
    """Update assignments, metadata, or transition weld joint lifecycle status."""
    joint = get_record_or_404(db, WeldJoint, joint_id, "WeldJoint")
    updates = payload.model_dump(exclude_unset=True)

    _validate_joint_references(
        db,
        wps_id=updates.get("wps_id"),
        station_id=updates.get("station_id"),
        welder_id=updates.get("welder_id"),
        machine_id=updates.get("machine_id"),
    )

    next_status: Optional[JointStatus] = updates.pop("status", None)
    accepted_by: Optional[str] = updates.pop("accepted_by", None)

    if next_status is not None:
        current_status = JointStatus(joint.status)
        allowed = ALLOWED_JOINT_TRANSITIONS[current_status]
        if next_status not in allowed:
            raise AppError(
                message=f"Invalid joint status transition from {current_status.value} to {next_status.value}.",
                status_code=422,
                error_code="invalid_status_transition",
            )
        if next_status == JointStatus.ACCEPTED and current_status != JointStatus.ACCEPTED:
            if not accepted_by:
                raise AppError(
                    message="Final joint acceptance requires an inspector identifier in 'accepted_by'.",
                    status_code=422,
                    error_code="inspector_required",
                )
            joint.accepted_by = accepted_by
            joint.accepted_at = utc_now()
        elif next_status == JointStatus.REWORK_REQUIRED:
            joint.accepted_by = None
            joint.accepted_at = None

        joint.status = next_status.value

    for field_name, field_value in updates.items():
        setattr(joint, field_name, field_value)

    return commit_instance(db, joint)
