"""Pydantic schemas for WeldJoint resources."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import JointStatus
from app.schemas.common import clean_optional_text, require_non_blank


class JointCreate(BaseModel):
    """Payload to register a new weld joint in PLANNED state."""

    joint_code: str = Field(min_length=1, max_length=64)
    ship_id: uuid.UUID
    wps_id: uuid.UUID
    station_id: Optional[uuid.UUID] = None
    welder_id: Optional[uuid.UUID] = None
    machine_id: Optional[uuid.UUID] = None
    location: str = Field(min_length=1, max_length=200)
    notes: Optional[str] = None
    status: JointStatus = Field(
        default=JointStatus.PLANNED,
        description="New weld joints must start in PLANNED state.",
    )

    @field_validator("joint_code", "location")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)

    @field_validator("status")
    @classmethod
    def validate_initial_status(cls, value: JointStatus) -> JointStatus:
        if value != JointStatus.PLANNED:
            raise ValueError("A newly created weld joint must start in PLANNED status.")
        return value


class JointUpdate(BaseModel):
    """Payload to update assignments, location, or lifecycle status of a weld joint."""

    wps_id: Optional[uuid.UUID] = None
    station_id: Optional[uuid.UUID] = None
    welder_id: Optional[uuid.UUID] = None
    machine_id: Optional[uuid.UUID] = None
    location: Optional[str] = Field(default=None, min_length=1, max_length=200)
    notes: Optional[str] = None
    status: Optional[JointStatus] = None
    accepted_by: Optional[str] = Field(
        default=None,
        max_length=120,
        description="Inspector identifier required when setting status to ACCEPTED.",
    )

    @field_validator("location")
    @classmethod
    def validate_location(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value, "location")

    @field_validator("notes", "accepted_by")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class JointResponse(BaseModel):
    """Serialized WeldJoint record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    joint_code: str
    ship_id: uuid.UUID
    wps_id: uuid.UUID
    station_id: Optional[uuid.UUID]
    welder_id: Optional[uuid.UUID]
    machine_id: Optional[uuid.UUID]
    location: str
    status: JointStatus
    notes: Optional[str]
    accepted_by: Optional[str]
    accepted_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
