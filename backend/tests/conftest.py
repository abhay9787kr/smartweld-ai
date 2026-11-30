"""Pytest configuration and shared fixtures for SmartWeld AI backend tests."""

from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.core.config import Settings
from app.database.base import Base
from app.database.session import enable_sqlite_foreign_keys, get_db
from app.main import create_app


@pytest.fixture()
def test_settings() -> Settings:
    """Provide deterministic settings for isolated unit/integration tests."""
    return Settings(
        APP_NAME="SmartWeld AI Test API",
        APP_VERSION="0.1.0",
        ENVIRONMENT="test",
        DEBUG=False,
        LOG_LEVEL="WARNING",
        CORS_ORIGINS=["http://localhost:5173"],
        DATABASE_URL="sqlite+pysqlite:///:memory:",
    )


@pytest.fixture()
def sqlite_session() -> Generator[Session, None, None]:
    """Create an isolated in-memory SQLite session with all registry tables."""
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    enable_sqlite_foreign_keys(engine)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(test_settings: Settings, sqlite_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to a working in-memory SQLAlchemy session."""
    app = create_app(custom_settings=test_settings)

    def override_get_db() -> Generator[Session, None, None]:
        yield sqlite_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


class BrokenSession:
    """Stub session that simulates a database connectivity failure."""

    def execute(self, *args, **kwargs):
        raise SQLAlchemyError("Simulated database outage")


@pytest.fixture()
def broken_db_client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient whose database session fails SELECT 1."""
    app = create_app(custom_settings=test_settings)

    def override_get_db():
        yield BrokenSession()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
