"""Shared Pydantic schema helpers and pagination response contracts."""

from typing import Generic, List, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


def require_non_blank(value: str, field_name: str = "value") -> str:
    """Strip surrounding whitespace and ensure a required string is not blank."""
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} must not be blank.")
    return stripped


def clean_optional_text(value: Optional[str]) -> Optional[str]:
    """Normalize optional string values by converting blank strings to None."""
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class PaginatedResponse(BaseModel, Generic[T]):
    """Standard paginated list envelope returned by registry collection endpoints."""

    items: List[T] = Field(description="Page of matching records.")
    total: int = Field(ge=0, description="Total number of matching records.")
    limit: int = Field(ge=1, description="Maximum items requested per page.")
    offset: int = Field(ge=0, description="Zero-based offset into the result set.")
