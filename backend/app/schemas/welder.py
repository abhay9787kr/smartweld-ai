"""Pydantic schemas for Welder resources."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import clean_optional_text, require_non_blank


class WelderCreate(BaseModel):
    """Payload to register a certified welder."""

    welder_code: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=200)
    qualification_reference: Optional[str] = Field(default=None, max_length=128)
    qualification_details: Optional[str] = None
    is_active: bool = True

    @field_validator("welder_code", "name")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)

    @field_validator("qualification_reference", "qualification_details")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class WelderUpdate(BaseModel):
    """Payload to update welder qualification or active status."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    qualification_reference: Optional[str] = Field(default=None, max_length=128)
    qualification_details: Optional[str] = None
    is_active: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value, "name")

    @field_validator("qualification_reference", "qualification_details")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class WelderResponse(BaseModel):
    """Serialized Welder record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    welder_code: str
    name: str
    qualification_reference: Optional[str]
    qualification_details: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime
