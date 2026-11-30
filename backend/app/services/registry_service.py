"""Generic registry persistence helpers shared across resource services."""

import uuid
from typing import Any, Dict, List, Optional, Sequence, Tuple, Type, TypeVar

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.core.exceptions import AppError

ModelT = TypeVar("ModelT")


def get_record_or_404(
    db: Session,
    model_cls: Type[ModelT],
    record_id: uuid.UUID,
    resource_label: str,
) -> ModelT:
    """Fetch a single entity by UUID primary key or raise a 404 AppError."""
    record = db.get(model_cls, record_id)
    if record is None:
        raise AppError(
            message=f"{resource_label} '{record_id}' was not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="not_found",
        )
    return record


def ensure_unique_field(
    db: Session,
    model_cls: Type[ModelT],
    column: InstrumentedAttribute[Any],
    value: Any,
    field_label: str,
) -> None:
    """Raise 409 Conflict if a record with the given unique field already exists."""
    existing = db.scalar(select(model_cls).where(column == value).limit(1))
    if existing is not None:
        raise AppError(
            message=f"A record with {field_label} '{value}' already exists.",
            status_code=status.HTTP_409_CONFLICT,
            error_code="duplicate_code",
        )


def paginate_records(
    db: Session,
    model_cls: Type[ModelT],
    limit: int,
    offset: int,
    filters: Sequence[Any] = (),
    order_by: Optional[Any] = None,
) -> Tuple[List[ModelT], int]:
    """Return a page of records and total matching count."""
    count_stmt = select(func.count()).select_from(model_cls)
    items_stmt = select(model_cls)

    for condition in filters:
        count_stmt = count_stmt.where(condition)
        items_stmt = items_stmt.where(condition)

    if order_by is not None:
        items_stmt = items_stmt.order_by(order_by)

    total = int(db.scalar(count_stmt) or 0)
    items = list(db.scalars(items_stmt.offset(offset).limit(limit)).all())
    return items, total


def commit_instance(
    db: Session,
    instance: ModelT,
    conflict_message: str = "Operation violates a database uniqueness or reference constraint.",
) -> ModelT:
    """Commit a staged ORM instance, mapping IntegrityError to HTTP 409."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            message=conflict_message,
            status_code=status.HTTP_409_CONFLICT,
            error_code="integrity_conflict",
        ) from exc
    db.refresh(instance)
    return instance


def apply_partial_updates(instance: Any, updates: Dict[str, Any]) -> None:
    """Apply partial field updates onto a SQLAlchemy model instance."""
    for field_name, field_value in updates.items():
        setattr(instance, field_name, field_value)


def create_unique_record(
    db: Session,
    model_cls: Type[ModelT],
    unique_column: InstrumentedAttribute[Any],
    unique_value: Any,
    unique_label: str,
    data: Dict[str, Any],
) -> ModelT:
    """Check uniqueness, instantiate model_cls, and persist cleanly."""
    ensure_unique_field(db, model_cls, unique_column, unique_value, unique_label)
    instance = model_cls(**data)
    db.add(instance)
    return commit_instance(
        db,
        instance,
        conflict_message=f"A record with {unique_label} '{unique_value}' already exists.",
    )


def update_record_by_id(
    db: Session,
    model_cls: Type[ModelT],
    record_id: uuid.UUID,
    resource_label: str,
    updates: Dict[str, Any],
) -> ModelT:
    """Fetch record by UUID, apply partial updates, and commit."""
    instance = get_record_or_404(db, model_cls, record_id, resource_label)
    apply_partial_updates(instance, updates)
    return commit_instance(db, instance)
