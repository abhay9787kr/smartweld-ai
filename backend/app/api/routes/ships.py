"""REST endpoints for Ship registry management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.enums import ShipStatus
from app.models.ship import Ship
from app.schemas.common import PaginatedResponse
from app.schemas.ship import ShipCreate, ShipResponse, ShipUpdate
from app.services.registry_service import (
    create_unique_record,
    get_record_or_404,
    paginate_records,
    update_record_by_id,
)

router = APIRouter(prefix="/ships", tags=["Ships"])


@router.get(
    "",
    response_model=PaginatedResponse[ShipResponse],
    summary="List registered ships",
)
def list_ships(
    status_filter: Optional[ShipStatus] = Query(default=None, alias="status"),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ShipResponse]:
    """Return a paginated list of ships."""
    filters = [Ship.status == status_filter.value] if status_filter is not None else []
    items, total = paginate_records(
        db,
        Ship,
        limit=pagination.limit,
        offset=pagination.offset,
        filters=filters,
        order_by=Ship.created_at.desc(),
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=ShipResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new ship",
)
def create_ship(
    payload: ShipCreate,
    db: Session = Depends(get_db),
) -> Ship:
    """Create a new ship with a unique ship_code."""
    data = payload.model_dump()
    data["status"] = payload.status.value
    return create_unique_record(
        db,
        Ship,
        Ship.ship_code,
        payload.ship_code,
        "ship_code",
        data,
    )


@router.get(
    "/{ship_id}",
    response_model=ShipResponse,
    summary="Get ship by ID",
)
def get_ship(ship_id: uuid.UUID, db: Session = Depends(get_db)) -> Ship:
    """Retrieve a single ship by its UUID."""
    return get_record_or_404(db, Ship, ship_id, "Ship")


@router.patch(
    "/{ship_id}",
    response_model=ShipResponse,
    summary="Update ship details or archive status",
)
def update_ship(
    ship_id: uuid.UUID,
    payload: ShipUpdate,
    db: Session = Depends(get_db),
) -> Ship:
    """Partially update a ship record (supports ARCHIVED status instead of deletion)."""
    updates = payload.model_dump(exclude_unset=True)
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value
    return update_record_by_id(db, Ship, ship_id, "Ship", updates)
