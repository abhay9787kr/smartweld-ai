"""Pydantic request and response schemas."""

from app.schemas.common import PaginatedResponse
from app.schemas.health import LivenessResponse, ReadinessResponse
from app.schemas.joint import JointCreate, JointResponse, JointUpdate
from app.schemas.machine import MachineCreate, MachineResponse, MachineUpdate
from app.schemas.ship import ShipCreate, ShipResponse, ShipUpdate
from app.schemas.station import StationCreate, StationResponse, StationUpdate
from app.schemas.welder import WelderCreate, WelderResponse, WelderUpdate
from app.schemas.wps import ParameterLimitSpec, WPSCreate, WPSResponse, WPSUpdate

__all__ = [
    "JointCreate",
    "JointResponse",
    "JointUpdate",
    "LivenessResponse",
    "MachineCreate",
    "MachineResponse",
    "MachineUpdate",
    "PaginatedResponse",
    "ParameterLimitSpec",
    "ReadinessResponse",
    "ShipCreate",
    "ShipResponse",
    "ShipUpdate",
    "StationCreate",
    "StationResponse",
    "StationUpdate",
    "WelderCreate",
    "WelderResponse",
    "WelderUpdate",
    "WPSCreate",
    "WPSResponse",
    "WPSUpdate",
]
