"""ORM models package.

Phase 1 intentionally defines no domain tables yet. Future phases will add
workstations, ships/joints, weld jobs, telemetry records, and inspection entities
inheriting from `app.database.base.Base`.
"""

from app.database.base import Base

__all__ = ["Base"]
