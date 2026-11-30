"""Pydantic schemas for Welding Procedure Specification (WPS) resources."""

import uuid
from datetime import datetime
from typing import Dict, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import clean_optional_text, require_non_blank


class ParameterLimitSpec(BaseModel):
    """Configurable parameter window with explicit engineering unit and bounds."""

    unit: str = Field(min_length=1, max_length=32, description="Engineering unit (e.g., V, A, L/min).")
    min: float = Field(description="Minimum allowed parameter value.")
    max: float = Field(description="Maximum allowed parameter value.")

    @field_validator("unit")
    @classmethod
    def validate_unit(cls, value: str) -> str:
        return require_non_blank(value, "unit")

    @model_validator(mode="after")
    def validate_bounds(self) -> "ParameterLimitSpec":
        if self.max < self.min:
            raise ValueError("Parameter limit max must be greater than or equal to min.")
        return self


def _validate_parameter_limits_map(
    limits: Dict[str, ParameterLimitSpec],
) -> Dict[str, ParameterLimitSpec]:
    """Ensure parameter limits map is non-empty and keys are clean identifiers."""
    if not limits:
        raise ValueError("At least one configurable parameter limit is required.")
    normalized: Dict[str, ParameterLimitSpec] = {}
    for key, spec in limits.items():
        clean_key = require_non_blank(key, "parameter name")
        normalized[clean_key] = spec
    return normalized


class WPSCreate(BaseModel):
    """Payload to create a Welding Procedure Specification."""

    wps_code: str = Field(min_length=1, max_length=64)
    revision: str = Field(min_length=1, max_length=32)
    welding_process: str = Field(min_length=1, max_length=64)
    base_material: str = Field(min_length=1, max_length=150)
    filler_material: Optional[str] = Field(default=None, max_length=150)
    material_notes: Optional[str] = None
    thickness_min_mm: float = Field(gt=0)
    thickness_max_mm: float = Field(gt=0)
    is_approved: bool = False
    is_active: bool = True
    parameter_limits: Dict[str, ParameterLimitSpec]

    @field_validator("wps_code", "revision", "welding_process", "base_material")
    @classmethod
    def validate_required_strings(cls, value: str) -> str:
        return require_non_blank(value)

    @field_validator("filler_material", "material_notes")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)

    @field_validator("parameter_limits")
    @classmethod
    def validate_limits(
        cls, value: Dict[str, ParameterLimitSpec]
    ) -> Dict[str, ParameterLimitSpec]:
        return _validate_parameter_limits_map(value)

    @model_validator(mode="after")
    def validate_thickness_range(self) -> "WPSCreate":
        if self.thickness_max_mm < self.thickness_min_mm:
            raise ValueError("thickness_max_mm must be greater than or equal to thickness_min_mm.")
        return self


class WPSUpdate(BaseModel):
    """Payload to update a WPS specification or approval/active flags."""

    revision: Optional[str] = Field(default=None, min_length=1, max_length=32)
    welding_process: Optional[str] = Field(default=None, min_length=1, max_length=64)
    base_material: Optional[str] = Field(default=None, min_length=1, max_length=150)
    filler_material: Optional[str] = Field(default=None, max_length=150)
    material_notes: Optional[str] = None
    thickness_min_mm: Optional[float] = Field(default=None, gt=0)
    thickness_max_mm: Optional[float] = Field(default=None, gt=0)
    is_approved: Optional[bool] = None
    is_active: Optional[bool] = None
    parameter_limits: Optional[Dict[str, ParameterLimitSpec]] = None

    @field_validator("revision", "welding_process", "base_material")
    @classmethod
    def validate_optional_strings(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return require_non_blank(value)

    @field_validator("filler_material", "material_notes")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_text(value)

    @field_validator("parameter_limits")
    @classmethod
    def validate_limits(
        cls, value: Optional[Dict[str, ParameterLimitSpec]]
    ) -> Optional[Dict[str, ParameterLimitSpec]]:
        if value is None:
            return None
        return _validate_parameter_limits_map(value)

    @model_validator(mode="after")
    def validate_thickness_pair(self) -> "WPSUpdate":
        if (
            self.thickness_min_mm is not None
            and self.thickness_max_mm is not None
            and self.thickness_max_mm < self.thickness_min_mm
        ):
            raise ValueError("thickness_max_mm must be greater than or equal to thickness_min_mm.")
        return self


class WPSResponse(BaseModel):
    """Serialized WPS record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    wps_code: str
    revision: str
    welding_process: str
    base_material: str
    filler_material: Optional[str]
    material_notes: Optional[str]
    thickness_min_mm: float
    thickness_max_mm: float
    is_approved: bool
    is_active: bool
    parameter_limits: Dict[str, ParameterLimitSpec]
    created_at: datetime
    updated_at: datetime
