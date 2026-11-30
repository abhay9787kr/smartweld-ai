"""REST endpoints for WeldingMachine registry management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.machine import WeldingMachine
from app.schemas.common import PaginatedResponse
from app.schemas.machine import MachineCreate, MachineResponse, MachineUpdate
from app.services.registry_service import (
    create_unique_record,
    get_record_or_404,
    paginate_records,
    update_record_by_id,
)

router = APIRouter(prefix="/machines", tags=["Welding Machines"])


@router.get(
    "",
    response_model=PaginatedResponse[MachineResponse],
    summary="List registered welding machines",
)
def list_machines(
    is_active: Optional[bool] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[MachineResponse]:
    """Return a paginated list of welding machines."""
    filters = [WeldingMachine.is_active == is_active] if is_active is not None else []
    items, total = paginate_records(
        db,
        WeldingMachine,
        limit=pagination.limit,
        offset=pagination.offset,
        filters=filters,
        order_by=WeldingMachine.created_at.desc(),
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=MachineResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new welding machine",
)
def create_machine(
    payload: MachineCreate,
    db: Session = Depends(get_db),
) -> WeldingMachine:
    """Register a welding machine with a unique machine_code."""
    return create_unique_record(
        db,
        WeldingMachine,
        WeldingMachine.machine_code,
        payload.machine_code,
        "machine_code",
        payload.model_dump(),
    )


@router.get(
    "/{machine_id}",
    response_model=MachineResponse,
    summary="Get welding machine by ID",
)
def get_machine(
    machine_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> WeldingMachine:
    """Retrieve a single welding machine by UUID."""
    return get_record_or_404(db, WeldingMachine, machine_id, "WeldingMachine")


@router.patch(
    "/{machine_id}",
    response_model=MachineResponse,
    summary="Update welding machine details or active state",
)
def update_machine(
    machine_id: uuid.UUID,
    payload: MachineUpdate,
    db: Session = Depends(get_db),
) -> WeldingMachine:
    """Partially update a welding machine record."""
    return update_record_by_id(
        db,
        WeldingMachine,
        machine_id,
        "WeldingMachine",
        payload.model_dump(exclude_unset=True),
    )
