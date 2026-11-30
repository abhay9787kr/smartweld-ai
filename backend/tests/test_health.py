"""Tests for health probes, CORS headers, OpenAPI docs, and error handling."""

from fastapi.testclient import TestClient

from app.core.config import Settings


def test_root_endpoint_returns_service_metadata(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["service"] == "SmartWeld AI Test API"
    assert payload["docs"] == "/docs"
    assert payload["health_live"] == "/api/v1/health/live"
    assert payload["health_ready"] == "/api/v1/health/ready"


def test_health_live_returns_alive(client: TestClient) -> None:
    response = client.get("/api/v1/health/live")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "alive"
    assert payload["service"] == "SmartWeld AI Test API"
    assert payload["version"] == "0.1.0"
    assert payload["environment"] == "test"
    assert "timestamp" in payload


def test_health_ready_returns_ready_when_database_connected(client: TestClient) -> None:
    response = client.get("/api/v1/health/ready")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ready"
    assert payload["database"] == "connected"
    assert payload["detail"] is None


def test_health_ready_returns_503_when_database_unavailable(
    broken_db_client: TestClient,
) -> None:
    response = broken_db_client.get("/api/v1/health/ready")
    assert response.status_code == 503
    payload = response.json()
    assert payload["status"] == "not_ready"
    assert payload["database"] == "disconnected"
    assert "failed" in payload["detail"].lower()


def test_cors_allows_configured_vite_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health/live",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_openapi_documents_health_endpoints(client: TestClient) -> None:
    schema_response = client.get("/openapi.json")
    assert schema_response.status_code == 200
    paths = schema_response.json()["paths"]
    assert "/api/v1/health/live" in paths
    assert "/api/v1/health/ready" in paths

    docs_response = client.get("/docs")
    assert docs_response.status_code == 200


def test_404_uses_structured_error_format(client: TestClient) -> None:
    response = client.get("/api/v1/nonexistent")
    assert response.status_code == 404
    payload = response.json()
    assert "error" in payload
    assert payload["error"]["code"] == "http_404"
    assert payload["error"]["path"] == "/api/v1/nonexistent"


def test_settings_parses_comma_separated_cors_origins() -> None:
    settings = Settings(
        CORS_ORIGINS="http://localhost:5173, http://127.0.0.1:5173",
        POSTGRES_USER="smartweld_dev",
        POSTGRES_PASSWORD="dev_password_placeholder",
        POSTGRES_DB="smartweld_ai",
    )
    assert settings.cors_origins_list == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    assert settings.sqlalchemy_database_url.startswith("postgresql+psycopg://")
