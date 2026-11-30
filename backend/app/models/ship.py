"""Ship / hull project ORM model."""

from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.enums import ShipStatus
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.joint import WeldJoint


class Ship(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Represents a vessel or hull project tracked in SmartWeld AI."""

    __tablename__ = "ships"

    ship_code: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    project_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=ShipStatus.ACTIVE.value,
        index=True,
    )

    joints: Mapped[List["WeldJoint"]] = relationship(
        back_populates="ship",
        passive_deletes=True,
    )
