"""Welding workstation ORM model."""

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.joint import WeldJoint


class WeldingStation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Registered shop-floor welding workstation.

    `last_seen_at` remains null until a real workstation heartbeat is received,
    ensuring registration never implies physical connectivity.
    """

    __tablename__ = "welding_stations"

    station_code: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    location: Mapped[str] = mapped_column(String(200), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        index=True,
    )
    last_seen_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        default=None,
    )

    joints: Mapped[List["WeldJoint"]] = relationship(
        back_populates="station",
        passive_deletes=True,
    )
