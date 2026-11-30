"""Weld joint traceability ORM model."""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.enums import JointStatus
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.machine import WeldingMachine
    from app.models.ship import Ship
    from app.models.station import WeldingStation
    from app.models.welder import Welder
    from app.models.wps import WPS


class WeldJoint(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Individual structural weld joint belonging to a ship and referencing a WPS."""

    __tablename__ = "weld_joints"
    __table_args__ = (
        UniqueConstraint(
            "ship_id",
            "joint_code",
            name="uq_weld_joints_ship_joint_code",
        ),
    )

    joint_code: Mapped[str] = mapped_column(
        String(64),
        index=True,
        nullable=False,
    )
    ship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ships.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    wps_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("wps_specifications.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    station_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("welding_stations.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    welder_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("welders.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    machine_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("welding_machines.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    location: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=JointStatus.PLANNED.value,
        index=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    accepted_by: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    accepted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    ship: Mapped["Ship"] = relationship(back_populates="joints")
    wps: Mapped["WPS"] = relationship(back_populates="joints")
    station: Mapped[Optional["WeldingStation"]] = relationship(back_populates="joints")
    welder: Mapped[Optional["Welder"]] = relationship(back_populates="joints")
    machine: Mapped[Optional["WeldingMachine"]] = relationship(back_populates="joints")
