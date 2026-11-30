"""Welding machine equipment ORM model."""

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.joint import WeldJoint


class WeldingMachine(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Welding power source / equipment asset tracked for calibration and traceability."""

    __tablename__ = "welding_machines"

    machine_code: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
    )
    make: Mapped[str] = mapped_column(String(120), nullable=False)
    model: Mapped[str] = mapped_column(String(120), nullable=False)
    machine_type: Mapped[str] = mapped_column(String(100), nullable=False)
    calibration_certificate: Mapped[Optional[str]] = mapped_column(
        String(128),
        nullable=True,
    )
    calibration_due_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    calibration_notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        index=True,
    )

    joints: Mapped[List["WeldJoint"]] = relationship(
        back_populates="machine",
        passive_deletes=True,
    )
