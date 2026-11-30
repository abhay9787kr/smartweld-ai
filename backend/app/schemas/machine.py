"""Pydantic schemas for WeldingMachine resources."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import clean_optional_text, require_non_blank


class MachineCreate(BaseModel):
    """Payload to register a welding machine asset."""

    machine_code: str = Field(min_length=1, max_length=64)
    make: str = Field(min_length=1, max_length=120)
    model: str = Field(min_length=1, max_length=120)
    machine_type: str = Field(min_length=1, max_length=100)
    calibration_certificate: Optional[str] = Field(default=None, max_length=128)
    calibration_due_at: Optional[datetime] = None
    calibration_notes: Optional[str] = None
    is_active: bool = True

    @field_validator("machine_code", "make", "model", "machine_type")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)

    @field_validator("calibration_certificate", "calibration_notes")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class MachineUpdate(BaseModel):
    """Payload to update welding machine details, calibration, or active status."""

    make: Optional[str] = Field(default=None, min_length=1, max_length=120)
    model: Optional[str] = Field(default=None, min_length=1, max_length=120)
    machine_type: Optional[str] = Field(default=None, min_length=1, max_length=100)
    calibration_certificate: Optional[str] = Field(default=None, max_length=128)
    calibration_due_at: Optional[datetime] = None
    calibration_notes: Optional[str] = None
    is_active: Optional[bool] = None

    @field_validator("make", "model", "machine_type")
    @classmethod
    def validate_optional_strings(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value)

    @field_validator("calibration_certificate", "calibration_notes")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)


class MachineResponse(BaseModel):
    """Serialized WeldingMachine record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    machine_code: str
    make: str
    model: str
    machine_type: str
    calibration_certificate: Optional[str]
    calibration_due_at: Optional[datetime]
    calibration_notes: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime
