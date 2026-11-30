# SmartWeld AI — Architecture & Phase 1 Boundaries

## System Topology

SmartWeld AI follows a **centralized hub-and-spoke architecture**:

```text
+-----------------------------------+
|  Workstation Units (Shop Floor)   |
|  - /station/demo (UI Shell)       |
|  - Future: Sensors & Camera Edge  |
+-----------------+-----------------+
                  | HTTP/JSON (CORS-protected)
                  v
+-----------------------------------+
|  Central Office Server (FastAPI)  |
|  - /api/v1/health/live            |
|  - /api/v1/health/ready           |
|  - Structured JSON Logging        |
|  - Centralized Exception Handlers |
+-----------------+-----------------+
                  | SQLAlchemy 2.x + psycopg
                  v
+-----------------------------------+
|  PostgreSQL 16 (Docker Volume)    |
|  - Bound to 127.0.0.1:5432        |
|  - Persistent volume: pgdata      |
+-----------------------------------+
```

## Backend Modularity (`backend/app/`)

- **`core/`**: Environment-driven configuration via `pydantic-settings`, JSON structured logging, and uniform HTTP/validation/unhandled exception responses.
- **`database/`**: SQLAlchemy 2.x `DeclarativeBase`, engine factory with `pool_pre_ping`, session dependency (`get_db`), and lightweight connectivity probing (`SELECT 1`).
- **`models/` & `schemas/`**: Clean separation between ORM persistence models (empty in Phase 1) and Pydantic v2 API contracts.
- **`services/`**: Application service layer decoupling route handlers from infrastructure probes. Future AI inference adapters and hardware ingestion services will be added here without rewriting API routing or database plumbing.
- **`api/routes/`**: Versioned `/api/v1` endpoints documented automatically via OpenAPI (`/docs`, `/redoc`, `/openapi.json`).

## Frontend Architecture (`frontend/src/`)

- **Central Office (`/office`)**: Dark industrial layout (`OfficeLayout`) with responsive sidebar navigation across Overview, Welding Stations, Ships & Joints, AI Inspection, Traceability, Reports, and Settings. Displays real backend/DB connectivity from `/api/v1/health/*` and honest zero/empty states everywhere else.
- **Workstation Console (`/station/demo`)**: High-contrast shop-floor layout (`StationLayout` + `StationConsolePage`) designed for legibility and large touch targets. Clearly marks hardware connection, sensor telemetry, and image AI submission as *Not Yet Implemented*.

## Current Limitations (Phase 1)

1. **No Domain Persistence Yet**: Database tables for workstations, ships, weld joints, sensor samples, and inspections are deferred to Phase 2.
2. **No Hardware Connectivity**: Arc voltage, current, wire feed speed, and gas flow channels do not read from physical sensors or PLCs.
3. **No Machine Control**: Start/stop or parameter override controls for welding machines are explicitly excluded.
4. **No AI Model**: Weld photo selection in `/station/demo` provides a local browser preview only; image upload and defect classification are not implemented.

## Structural Notes & Deviations

- Added root `.env.example` alongside `docker-compose.yml` so PostgreSQL credentials are never hardcoded inside `docker-compose.yml`.
- Added `backend/pytest.ini` (`pythonpath = .`) for zero-friction test discovery.
- Added standard Vite/Tailwind root config files (`package.json`, `tsconfig*.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `src/main.tsx`, `src/index.css`, `src/vite-env.d.ts`) required to compile and bundle the React + TypeScript + Tailwind application.
