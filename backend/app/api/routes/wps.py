"""REST endpoints for Welding Procedure Specification (WPS) management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.wps import WPS
from app.schemas.common import PaginatedResponse
from app.schemas.wps import WPSCreate, WPSResponse, WPSUpdate
from app.services.registry_service import get_record_or_404, paginate_records
from app.services.wps_service import create_wps, update_wps

router = APIRouter(prefix="/wps", tags=["WPS"])


@router.get(
    "",
    response_model=PaginatedResponse[WPSResponse],
    summary="List registered WPS documents",
)
def list_wps(
    is_approved: Optional[bool] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[WPSResponse]:
    """Return a paginated list of Welding Procedure Specifications."""
    filters = []
    if is_approved is not None:
        filters.append(WPS.is_approved == is_approved)
    if is_active is not None:
        filters.append(WPS.is_active == is_active)

    items, total = paginate_records(
        db,
        WPS,
        limit=pagination.limit,
        offset=pagination.offset,
        filters=filters,
        order_by=WPS.created_at.desc(),
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=WPSResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new WPS",
)
def create_wps_endpoint(
    payload: WPSCreate,
    db: Session = Depends(get_db),
) -> WPS:
    """Create a WPS with configurable unit-typed parameter limits."""
    return create_wps(db, payload)


@router.get(
    "/{wps_id}",
    response_model=WPSResponse,
    summary="Get WPS by ID",
)
def get_wps(wps_id: uuid.UUID, db: Session = Depends(get_db)) -> WPS:
    """Retrieve a single WPS by UUID."""
    return get_record_or_404(db, WPS, wps_id, "WPS")


@router.patch(
    "/{wps_id}",
    response_model=WPSResponse,
    summary="Update a WPS specification",
)
def update_wps_endpoint(
    wps_id: uuid.UUID,
    payload: WPSUpdate,
    db: Session = Depends(get_db),
) -> WPS:
    """Partially update a WPS record while preserving thickness-range invariants."""
    return update_wps(db, wps_id, payload)
