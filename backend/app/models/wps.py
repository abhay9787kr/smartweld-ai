"""Welding Procedure Specification (WPS) ORM model."""

from typing import TYPE_CHECKING, Any, Dict, List, Optional

from sqlalchemy import JSON, Boolean, CheckConstraint, Float, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.joint import WeldJoint


class WPS(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Configurable Welding Procedure Specification with unit-typed parameter limits."""

    __tablename__ = "wps_specifications"
    __table_args__ = (
        CheckConstraint("thickness_min_mm > 0", name="ck_wps_thickness_min_positive"),
        CheckConstraint(
            "thickness_max_mm >= thickness_min_mm",
            name="ck_wps_thickness_range",
        ),
    )

    wps_code: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
    )
    revision: Mapped[str] = mapped_column(String(32), nullable=False)
    welding_process: Mapped[str] = mapped_column(String(64), nullable=False)
    base_material: Mapped[str] = mapped_column(String(150), nullable=False)
    filler_material: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    material_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    thickness_min_mm: Mapped[float] = mapped_column(Float, nullable=False)
    thickness_max_mm: Mapped[float] = mapped_column(Float, nullable=False)
    is_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        index=True,
    )
    parameter_limits: Mapped[Dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
    )

    joints: Mapped[List["WeldJoint"]] = relationship(
        back_populates="wps",
        passive_deletes=True,
    )
