"""Pydantic schemas for Ship resources."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ShipStatus
from app.schemas.common import clean_optional_text, require_non_blank


class ShipCreate(BaseModel):
    """Payload to register a new ship/hull project."""

    ship_code: str = Field(min_length=1, max_length=64, description="Unique ship code.")
    name: str = Field(min_length=1, max_length=200, description="Ship or vessel name.")
    project_description: Optional[str] = Field(
        default=None,
        description="Optional hull or project scope description.",
    )
    status: ShipStatus = Field(
        default=ShipStatus.ACTIVE,
        description="Initial ship lifecycle status.",
    )

    @field_validator("ship_code", "name")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)

    @field_validator("project_description")
    @classmethod
    def validate_description(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class ShipUpdate(BaseModel):
    """Payload to update ship details or transition status (including ARCHIVED)."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    project_description: Optional[str] = None
    status: Optional[ShipStatus] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value, "name")

    @field_validator("project_description")
    @classmethod
    def validate_description(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class ShipResponse(BaseModel):
    """Serialized Ship record returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ship_code: str
    name: str
    project_description: Optional[str]
    status: ShipStatus
    created_at: datetime
    updated_at: datetime
