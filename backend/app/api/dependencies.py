"""Shared FastAPI route dependencies."""

from dataclasses import dataclass

from fastapi import Query


@dataclass(frozen=True)
class PaginationParams:
    """Validated pagination offset and limit parameters."""

    limit: int
    offset: int


def get_pagination_params(
    limit: int = Query(default=20, ge=1, le=100, description="Maximum records per page."),
    offset: int = Query(default=0, ge=0, description="Zero-based offset."),
) -> PaginationParams:
    """Parse and validate standard pagination query parameters."""
    return PaginationParams(limit=limit, offset=offset)
