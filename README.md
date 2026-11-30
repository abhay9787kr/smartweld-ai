# SmartWeld AI — Team Vaidyax

**Core Registry Foundation** for **SmartWeld AI**, an industrial welding quality monitoring and traceability platform built for the TechXpress Hackathon.

## Overview

SmartWeld AI uses a **centralized office server** architecture designed to coordinate multiple shop-floor welding workstations.

**Currently Implemented (Foundation + Core Registry Backend):**
- Monorepo layout (`frontend/`, `backend/`, `docs/`).
- FastAPI Central Office Server with `/api/v1/health/live`, `/api/v1/health/ready`, CORS configuration, structured JSON logging, centralized error handling, and OpenAPI docs (`/docs`).
- SQLAlchemy 2.x models, Alembic migrations, Pydantic v2 validation schemas, and REST APIs under `/api/v1` for **Ships**, **Welding Stations**, **Welders**, **Welding Machines**, **WPS**, and **Weld Joints**.
- PostgreSQL 16 via Docker Compose (`smartweld-postgres`).
- React + Vite + TypeScript + Tailwind CSS frontend with `/office` (Central Office Dashboard) and `/station/demo` (high-contrast Welding Unit shell).

**Explicitly Out of Scope in Current Milestone:**
- No AI/ML defect detection model, image upload pipeline, or accuracy claims.
- No hardware drivers, PLC integration, or simulated sensor readings.
- No machine start/stop control.

## Core Registry Entities & API Endpoints

All collection `GET` endpoints support `limit` (`1..100`, default `20`) and `offset` (`>=0`, default `0`) pagination and return `{ items, total, limit, offset }`. Traceability records are never hard-deleted; use `status="ARCHIVED"`, `is_enabled=false`, or `is_active=false` via `PATCH`.

| Resource | Endpoints (`/api/v1/...`) | Notes |
| --- | --- | --- |
| Health | `GET /health/live`, `GET /health/ready` | Liveness and PostgreSQL readiness probes |
| Ships | `GET /ships`, `POST /ships`, `GET /ships/{id}`, `PATCH /ships/{id}` | Unique `ship_code`; status `PLANNED`, `ACTIVE`, `COMPLETED`, `ARCHIVED` |
| Welding Stations | `GET /stations`, `POST /stations`, `GET /stations/{id}`, `PATCH /stations/{id}` | Unique `station_code`; `last_seen_at` stays `null` without a real heartbeat |
| Welders | `GET /welders`, `POST /welders`, `GET /welders/{id}`, `PATCH /welders/{id}` | Unique `welder_code`, qualification reference/details |
| Welding Machines | `GET /machines`, `POST /machines`, `GET /machines/{id}`, `PATCH /machines/{id}` | Unique `machine_code`, make/model/type, calibration fields |
| WPS | `GET /wps`, `POST /wps`, `GET /wps/{id}`, `PATCH /wps/{id}` | Unique `wps_code`, thickness range, configurable `parameter_limits` |
| Weld Joints | `GET /joints`, `POST /joints`, `GET /joints/{id}`, `PATCH /joints/{id}` | `joint_code` unique per ship; starts `PLANNED`; inspector-controlled `ACCEPTED` |

### Representative API Examples

**1. Create a WPS (`POST /api/v1/wps`)**

Request:
```json
{
  "wps_code": "WPS-FCAW-001",
  "revision": "Rev-A",
  "welding_process": "FCAW",
  "base_material": "ASTM A131 Grade AH36",
  "filler_material": "AWS A5.20 E71T-1",
  "thickness_min_mm": 8.0,
  "thickness_max_mm": 25.0,
  "is_approved": true,
  "parameter_limits": {
    "arc_voltage": { "unit": "V", "min": 22.0, "max": 28.0 },
    "welding_current": { "unit": "A", "min": 160.0, "max": 240.0 },
    "gas_flow": { "unit": "L/min", "min": 14.0, "max": 22.0 }
  }
}
```

Response (`201 Created`):
```json
{
  "id": "8f2b0d92-4f93-4e20-8c53-91b7c3e4d001",
  "wps_code": "WPS-FCAW-001",
  "revision": "Rev-A",
  "welding_process": "FCAW",
  "base_material": "ASTM A131 Grade AH36",
  "filler_material": "AWS A5.20 E71T-1",
  "material_notes": null,
  "thickness_min_mm": 8.0,
  "thickness_max_mm": 25.0,
  "is_approved": true,
  "is_active": true,
  "parameter_limits": {
    "arc_voltage": { "unit": "V", "min": 22.0, "max": 28.0 },
    "welding_current": { "unit": "A", "min": 160.0, "max": 240.0 },
    "gas_flow": { "unit": "L/min", "min": 14.0, "max": 22.0 }
  },
  "created_at": "2026-12-01T04:10:00Z",
  "updated_at": "2026-12-01T04:10:00Z"
}
```

**2. Create a Weld Joint (`POST /api/v1/joints`)**

Request:
```json
{
  "joint_code": "BLK01-J001",
  "ship_id": "3c7b4a20-2b8a-4e22-9f4f-10f4c55b0123",
  "wps_id": "8f2b0d92-4f93-4e20-8c53-91b7c3e4d001",
  "location": "Block 01 Keel Seam"
}
```

Response (`201 Created`):
```json
{
  "id": "9a1c8e77-52d0-4a13-8b10-00e5a7f6c999",
  "joint_code": "BLK01-J001",
  "ship_id": "3c7b4a20-2b8a-4e22-9f4f-10f4c55b0123",
  "wps_id": "8f2b0d92-4f93-4e20-8c53-91b7c3e4d001",
  "station_id": null,
  "welder_id": null,
  "machine_id": null,
  "location": "Block 01 Keel Seam",
  "status": "PLANNED",
  "notes": null,
  "accepted_by": null,
  "accepted_at": null,
  "created_at": "2026-12-01T04:11:00Z",
  "updated_at": "2026-12-01T04:11:00Z"
}
```

## Quick Start & Migrations

See [docs/development-setup.md](docs/development-setup.md) for full prerequisite details.

### 1. Start PostgreSQL (Docker Compose)

```bash
cp .env.example .env
# Edit .env and set a local development POSTGRES_PASSWORD
docker compose up -d
```

### 2. Setup Backend, Run Alembic Migrations & Start API

```bash
cd backend
cp .env.example .env
# Ensure POSTGRES_* values in backend/.env match root .env
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Apply database migrations (PostgreSQL must be running)
alembic upgrade head
alembic current

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API documentation is available at `http://localhost:8000/docs`.

### 3. Inspect or Create Future Migrations

```bash
cd backend
.venv/bin/alembic history
.venv/bin/alembic current
.venv/bin/alembic revision --autogenerate -m "describe schema change"
.venv/bin/alembic upgrade head
```

### 4. Start Frontend (React + Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

- Central Office Dashboard: `http://localhost:5173/office`
- Demo Welding Station: `http://localhost:5173/station/demo`

### 5. Run Verification Checks

```bash
# Backend tests
cd backend && .venv/bin/pytest

# Frontend typecheck & production build
cd frontend && npm run typecheck && npm run build
```
