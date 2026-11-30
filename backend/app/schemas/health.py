"""Schemas for health, readiness, and service status endpoints."""

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class LivenessResponse(BaseModel):
    """Response returned by the liveness probe endpoint."""

    status: Literal["alive"] = Field(description="Application process liveness state.")
    service: str = Field(description="Service name.")
    version: str = Field(description="Application semantic version.")
    environment: str = Field(description="Active deployment environment.")
    timestamp: datetime = Field(description="UTC timestamp of the health check.")


class ReadinessResponse(BaseModel):
    """Response returned by the readiness probe endpoint."""

    status: Literal["ready", "not_ready"] = Field(
        description="Overall readiness state including database dependency."
    )
    service: str = Field(description="Service name.")
    version: str = Field(description="Application semantic version.")
    database: Literal["connected", "disconnected"] = Field(
        description="PostgreSQL connectivity status."
    )
    timestamp: datetime = Field(description="UTC timestamp of the readiness check.")
    detail: Optional[str] = Field(
        default=None,
        description="Optional diagnostic message when a dependency is not ready.",
    )
