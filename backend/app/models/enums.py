"""Domain enumerations for SmartWeld AI core registry entities."""

from enum import Enum


class ShipStatus(str, Enum):
    """Lifecycle status for registered ship/vessel projects."""

    PLANNED = "PLANNED"
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class JointStatus(str, Enum):
    """Traceability lifecycle status for an individual weld joint."""

    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    WELDED = "WELDED"
    AWAITING_INSPECTION = "AWAITING_INSPECTION"
    ACCEPTED = "ACCEPTED"
    REWORK_REQUIRED = "REWORK_REQUIRED"
    REJECTED = "REJECTED"
