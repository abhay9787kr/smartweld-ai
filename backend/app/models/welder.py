"""Welder operator ORM model."""

from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.joint import WeldJoint


class Welder(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Certified welding operator registered for traceability."""

    __tablename__ = "welders"

    welder_code: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    qualification_reference: Mapped[Optional[str]] = mapped_column(
        String(128),
        nullable=True,
    )
    qualification_details: Mapped[Optional[str]] = mapped_column(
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
        back_populates="welder",
        passive_deletes=True,
    )
