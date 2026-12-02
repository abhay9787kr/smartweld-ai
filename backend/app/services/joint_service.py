"""Business logic and traceability validation for WeldJoint operations."""

import uuid
from typing import Any, Dict, List, Optional, Set, Tuple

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

_IMMUTABLE_STATUSES: Set[JointStatus] = {
    JointStatus.ACCEPTED,
    JointStatus.REJECTED,
}

_REASSIGNABLE_STATUSES: Set[JointStatus] = {
    JointStatus.PLANNED,
    JointStatus.REWORK_REQUIRED,
}

_ASSIGNMENT_FIELDS: Tuple[Tuple[str, str], ...] = (
    ("station_id", "welding station"),
    ("welder_id", "welder"),
    ("machine_id", "welding machine"),
    ("wps_id", "WPS"),
)


def _require_foreign_record(
    db: Session,
    model_cls: Any,
    record_id: uuid.UUID,
    label: str,
) -> Any:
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
    require_approved_wps: bool = False,
    require_active_ship: bool = False,
) -> None:
    """Validate foreign key existence, active/enabled flags, ship status, and WPS approval."""
    if ship_id is not None:
        ship = _require_foreign_record(db, Ship, ship_id, "ship")
        if require_active_ship and ship.status != ShipStatus.ACTIVE.value:
            raise AppError(
                message=(
                    f"Ship '{ship_id}' has status '{ship.status}' and must be ACTIVE to start welding."
                ),
                status_code=422,
                error_code="inactive_reference",
            )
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
                message=f"WPS '{wps_id}' is inactive and cannot be used.",
                status_code=422,
                error_code="inactive_reference",
            )
        if require_approved_wps and not wps.is_approved:
            raise AppError(
                message=f"WPS '{wps_id}' is not engineering-approved and cannot start welding.",
                status_code=422,
                error_code="wps_not_approved",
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
        # Note: calibration_certificate / calibration_due_at are preserved as informational
        # metadata until engineering/QA approves a formal calibration blocking policy.


def _validate_assignment_rules(
    joint: WeldJoint,
    current_status: JointStatus,
    next_status: Optional[JointStatus],
    updates: Dict[str, Any],
) -> None:
    """Enforce assignment matching on job start and lock active/completed jobs against reassignment."""
    is_starting_weld = next_status == JointStatus.IN_PROGRESS

    for field_name, label in _ASSIGNMENT_FIELDS:
        if field_name not in updates:
            continue
        incoming_value = updates[field_name]
        existing_value = getattr(joint, field_name)
        if incoming_value == existing_value:
            continue

        if current_status not in _REASSIGNABLE_STATUSES:
            raise AppError(
                message=f"Cannot reassign {label} while joint is in {current_status.value} state.",
                status_code=422,
                error_code="active_job_reassignment_forbidden",
            )

        if is_starting_weld and existing_value is not None:
            raise AppError(
                message=(
                    f"Assigned {label} does not match the joint's planned {label} assignment."
                ),
                status_code=422,
                error_code="assignment_mismatch",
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
    current_status = JointStatus(joint.status)

    if current_status in _IMMUTABLE_STATUSES:
        raise AppError(
            message=f"Joint in {current_status.value} state is locked for traceability and cannot be modified.",
            status_code=422,
            error_code="immutable_joint",
        )

    updates = payload.model_dump(exclude_unset=True)
    next_status: Optional[JointStatus] = updates.pop("status", None)
    accepted_by: Optional[str] = updates.pop("accepted_by", None)

    if next_status is not None:
        allowed = ALLOWED_JOINT_TRANSITIONS[current_status]
        if next_status not in allowed:
            raise AppError(
                message=f"Invalid joint status transition from {current_status.value} to {next_status.value}.",
                status_code=422,
                error_code="invalid_status_transition",
            )

    _validate_assignment_rules(
        joint=joint,
        current_status=current_status,
        next_status=next_status,
        updates=updates,
    )

    is_starting_weld = next_status == JointStatus.IN_PROGRESS
    effective_ship_id = joint.ship_id if is_starting_weld else None
    effective_wps_id = updates.get("wps_id", joint.wps_id if is_starting_weld else None)
    effective_station_id = (
        updates["station_id"]
        if "station_id" in updates
        else (joint.station_id if is_starting_weld else None)
    )
    effective_welder_id = (
        updates["welder_id"]
        if "welder_id" in updates
        else (joint.welder_id if is_starting_weld else None)
    )
    effective_machine_id = (
        updates["machine_id"]
        if "machine_id" in updates
        else (joint.machine_id if is_starting_weld else None)
    )

    if is_starting_weld:
        if effective_station_id is None:
            raise AppError(
                message="Starting welding requires a valid 'station_id' assignment.",
                status_code=422,
                error_code="assignment_required",
            )
        if effective_welder_id is None:
            raise AppError(
                message="Starting welding requires a valid 'welder_id' assignment.",
                status_code=422,
                error_code="assignment_required",
            )

    _validate_joint_references(
        db,
        ship_id=effective_ship_id,
        wps_id=effective_wps_id,
        station_id=effective_station_id,
        welder_id=effective_welder_id,
        machine_id=effective_machine_id,
        require_approved_wps=is_starting_weld,
        require_active_ship=is_starting_weld,
    )

    if next_status is not None:
        if next_status == JointStatus.ACCEPTED:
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
