"""REST endpoints for WeldingStation registry management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.station import WeldingStation
from app.schemas.common import PaginatedResponse
from app.schemas.station import StationCreate, StationResponse, StationUpdate
from app.services.registry_service import (
    create_unique_record,
    get_record_or_404,
    paginate_records,
    update_record_by_id,
)

router = APIRouter(prefix="/stations", tags=["Welding Stations"])


@router.get(
    "",
    response_model=PaginatedResponse[StationResponse],
    summary="List registered welding stations",
)
def list_stations(
    is_enabled: Optional[bool] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[StationResponse]:
    """Return a paginated list of registered welding stations."""
    filters = [WeldingStation.is_enabled == is_enabled] if is_enabled is not None else []
    items, total = paginate_records(
        db,
        WeldingStation,
        limit=pagination.limit,
        offset=pagination.offset,
        filters=filters,
        order_by=WeldingStation.created_at.desc(),
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=StationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new welding station",
)
def create_station(
    payload: StationCreate,
    db: Session = Depends(get_db),
) -> WeldingStation:
    """Register a welding workstation (last_seen_at remains null without heartbeat)."""
    return create_unique_record(
        db,
        WeldingStation,
        WeldingStation.station_code,
        payload.station_code,
        "station_code",
        payload.model_dump(),
    )


@router.get(
    "/{station_id}",
    response_model=StationResponse,
    summary="Get welding station by ID",
)
def get_station(
    station_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> WeldingStation:
    """Retrieve a single welding station by UUID."""
    return get_record_or_404(db, WeldingStation, station_id, "WeldingStation")


@router.patch(
    "/{station_id}",
    response_model=StationResponse,
    summary="Update welding station metadata or enabled state",
)
def update_station(
    station_id: uuid.UUID,
    payload: StationUpdate,
    db: Session = Depends(get_db),
) -> WeldingStation:
    """Partially update a welding station record."""
    return update_record_by_id(
        db,
        WeldingStation,
        station_id,
        "WeldingStation",
        payload.model_dump(exclude_unset=True),
    )
