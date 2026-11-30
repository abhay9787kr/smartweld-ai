"""Pydantic schemas for WeldingStation resources."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import require_non_blank


class StationCreate(BaseModel):
    """Payload to register a shop-floor welding workstation.

    Does not accept `last_seen_at` because physical connectivity can only be
    established by an authentic workstation heartbeat.
    """

    station_code: str = Field(
        min_length=1,
        max_length=64,
        description="Unique workstation code.",
    )
    name: str = Field(min_length=1, max_length=200)
    location: str = Field(min_length=1, max_length=200)
    is_enabled: bool = Field(
        default=True,
        description="Administrative enabled flag (does not imply online connection).",
    )

    @field_validator("station_code", "name", "location")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)


class StationUpdate(BaseModel):
    """Payload to update workstation metadata or enable/disable status."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    location: Optional[str] = Field(default=None, min_length=1, max_length=200)
    is_enabled: Optional[bool] = None

    @field_validator("name", "location")
    @classmethod
    def validate_optional_strings(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value)


class StationResponse(BaseModel):
    """Serialized WeldingStation record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    station_code: str
    name: str
    location: str
    is_enabled: bool
    last_seen_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
