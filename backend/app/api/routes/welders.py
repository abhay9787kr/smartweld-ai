"""REST endpoints for Welder registry management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.welder import Welder
from app.schemas.common import PaginatedResponse
from app.schemas.welder import WelderCreate, WelderResponse, WelderUpdate
from app.services.registry_service import (
    create_unique_record,
    get_record_or_404,
    paginate_records,
    update_record_by_id,
)

router = APIRouter(prefix="/welders", tags=["Welders"])


@router.get(
    "",
    response_model=PaginatedResponse[WelderResponse],
    summary="List registered welders",
)
def list_welders(
    is_active: Optional[bool] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[WelderResponse]:
    """Return a paginated list of certified welders."""
    filters = [Welder.is_active == is_active] if is_active is not None else []
    items, total = paginate_records(
        db,
        Welder,
        limit=pagination.limit,
        offset=pagination.offset,
        filters=filters,
        order_by=Welder.created_at.desc(),
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=WelderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new welder",
)
def create_welder(
    payload: WelderCreate,
    db: Session = Depends(get_db),
) -> Welder:
    """Register a welder with a unique welder_code."""
    return create_unique_record(
        db,
        Welder,
        Welder.welder_code,
        payload.welder_code,
        "welder_code",
        payload.model_dump(),
    )


@router.get(
    "/{welder_id}",
    response_model=WelderResponse,
    summary="Get welder by ID",
)
def get_welder(welder_id: uuid.UUID, db: Session = Depends(get_db)) -> Welder:
    """Retrieve a single welder by UUID."""
    return get_record_or_404(db, Welder, welder_id, "Welder")


@router.patch(
    "/{welder_id}",
    response_model=WelderResponse,
    summary="Update welder details or active state",
)
def update_welder(
    welder_id: uuid.UUID,
    payload: WelderUpdate,
    db: Session = Depends(get_db),
) -> Welder:
    """Partially update a welder record (use is_active=false instead of deleting)."""
    return update_record_by_id(
        db,
        Welder,
        welder_id,
        "Welder",
        payload.model_dump(exclude_unset=True),
    )
