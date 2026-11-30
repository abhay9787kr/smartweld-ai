"""REST endpoints for WeldJoint traceability management."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import PaginationParams, get_pagination_params
from app.database.session import get_db
from app.models.enums import JointStatus
from app.models.joint import WeldJoint
from app.schemas.common import PaginatedResponse
from app.schemas.joint import JointCreate, JointResponse, JointUpdate
from app.services.joint_service import create_joint, list_joints, update_joint
from app.services.registry_service import get_record_or_404

router = APIRouter(prefix="/joints", tags=["Weld Joints"])


@router.get(
    "",
    response_model=PaginatedResponse[JointResponse],
    summary="List weld joints",
)
def list_joints_endpoint(
    ship_id: Optional[uuid.UUID] = Query(default=None),
    status_filter: Optional[JointStatus] = Query(default=None, alias="status"),
    pagination: PaginationParams = Depends(get_pagination_params),
    db: Session = Depends(get_db),
) -> PaginatedResponse[JointResponse]:
    """Return a paginated list of weld joints."""
    items, total = list_joints(
        db,
        limit=pagination.limit,
        offset=pagination.offset,
        ship_id=ship_id,
        joint_status=status_filter,
    )
    return PaginatedResponse(
        items=items,
        total=total,
        limit=pagination.limit,
        offset=pagination.offset,
    )


@router.post(
    "",
    response_model=JointResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new weld joint in PLANNED state",
)
def create_joint_endpoint(
    payload: JointCreate,
    db: Session = Depends(get_db),
) -> WeldJoint:
    """Create a weld joint tied to a ship, WPS, and optional station/welder/machine."""
    return create_joint(db, payload)


@router.get(
    "/{joint_id}",
    response_model=JointResponse,
    summary="Get weld joint by ID",
)
def get_joint(joint_id: uuid.UUID, db: Session = Depends(get_db)) -> WeldJoint:
    """Retrieve a single weld joint by UUID."""
    return get_record_or_404(db, WeldJoint, joint_id, "WeldJoint")


@router.patch(
    "/{joint_id}",
    response_model=JointResponse,
    summary="Update weld joint assignments or lifecycle status",
)
def update_joint_endpoint(
    joint_id: uuid.UUID,
    payload: JointUpdate,
    db: Session = Depends(get_db),
) -> WeldJoint:
    """Update assignments or transition a joint's lifecycle status."""
    return update_joint(db, joint_id, payload)
