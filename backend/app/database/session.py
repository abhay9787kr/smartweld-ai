"""SQLAlchemy 2.x engine creation, session factory, and connectivity helper."""

import logging
from typing import Generator, Tuple

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings

logger = logging.getLogger(__name__)


def enable_sqlite_foreign_keys(target_engine: Engine) -> None:
    """Enable SQLite PRAGMA foreign_keys=ON so test DBs enforce FK constraints."""

    @event.listens_for(target_engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def build_engine(settings: Settings) -> Engine:
    """Create a configured SQLAlchemy 2.x Engine from application settings."""
    database_url = settings.sqlalchemy_database_url
    engine_kwargs = {
        "pool_pre_ping": settings.DB_POOL_PRE_PING,
        "echo": settings.DEBUG,
    }
    if not database_url.startswith("sqlite"):
        engine_kwargs["pool_size"] = settings.DB_POOL_SIZE
        engine_kwargs["max_overflow"] = settings.DB_MAX_OVERFLOW

    created_engine = create_engine(database_url, **engine_kwargs)
    if database_url.startswith("sqlite"):
        enable_sqlite_foreign_keys(created_engine)
    return created_engine


_settings = get_settings()
engine: Engine = build_engine(_settings)
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    class_=Session,
)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and close it reliably."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection(db: Session) -> Tuple[bool, str]:
    """Verify database connectivity by executing a lightweight SELECT 1 probe."""
    try:
        db.execute(text("SELECT 1"))
        return True, "connected"
    except SQLAlchemyError as exc:
        logger.warning(
            "Database readiness check failed",
            extra={"error_type": type(exc).__name__},
        )
        return False, "disconnected"
    except Exception as exc:  # pragma: no cover - defensive guard
        logger.error(
            "Unexpected error during database readiness check",
            extra={"error_type": type(exc).__name__},
        )
        return False, "disconnected"
