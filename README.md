# SmartWeld AI — Team Vaidyax

**Phase 1 Foundation** for **SmartWeld AI**, an industrial welding quality monitoring and traceability platform built for the TechXpress Hackathon.

## Overview

SmartWeld AI uses a **centralized office server** architecture designed to coordinate multiple shop-floor welding workstations. In full production, each welding workstation collects telemetry and post-weld photographs and sends them to the Central Office Server for persistence, AI visual inspection, traceability, and quality reporting.

**Phase 1 Scope (Current Implementation):**
- Clean monorepo layout (`frontend/`, `backend/`, `docs/`).
- FastAPI Central Office Server with `/api/v1/health/live`, `/api/v1/health/ready`, CORS configuration, structured JSON logging, centralized error handling, and OpenAPI docs (`/docs`).
- SQLAlchemy 2.x + `psycopg` PostgreSQL integration and Docker Compose database environment.
- React + Vite + TypeScript + Tailwind CSS frontend with two distinct routes:
  - `/office` — Central Office Dashboard (7 navigation views with honest empty states).
  - `/station/demo` — High-contrast Smart Welding Unit shell for welders.

**Explicitly Out of Scope in Phase 1:**
- No AI/ML defect detection model or accuracy claims.
- No hardware drivers, PLC integration, or fabricated sensor data.
- No machine start/stop control.
- No simulated live production metrics.

## Monorepo Structure

```text
smartweld-ai/
├── backend/                  # FastAPI + SQLAlchemy 2.x Central Office Server
│   ├── app/
│   │   ├── api/routes/       # REST route handlers (health probes)
│   │   ├── core/             # Config, structured logging, exception handlers
│   │   ├── database/         # SQLAlchemy DeclarativeBase and session engine
│   │   ├── models/           # ORM models package (ready for Phase 2)
│   │   ├── schemas/          # Pydantic v2 response/request contracts
│   │   ├── services/         # Business logic layer
│   │   └── main.py           # FastAPI app factory
│   ├── tests/                # Pytest test suite
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/                 # React + Vite + TypeScript + Tailwind CSS
│   ├── src/
│   │   ├── app/              # App shell and React Router configuration
│   │   ├── components/       # Reusable UI primitives
│   │   ├── layouts/          # OfficeLayout and StationLayout
│   │   ├── pages/
│   │   │   ├── office/       # Overview, Stations, Ships & Joints, AI Inspection, Traceability, Reports, Settings
│   │   │   └── station/      # High-contrast welder console (/station/demo)
│   │   ├── services/         # Typed API client & health service
│   │   └── types/            # Strict TypeScript definitions
│   └── .env.example
├── docs/
│   ├── architecture.md
│   └── development-setup.md
├── .env.example              # Docker Compose PostgreSQL environment template
├── .gitignore
└── docker-compose.yml
```

## Quick Start

See [docs/development-setup.md](docs/development-setup.md) for full prerequisite and environment setup details.

### 1. Start PostgreSQL (Docker Compose)

```bash
cp .env.example .env
# Edit .env and set a local development POSTGRES_PASSWORD
docker compose up -d
```

### 2. Start Backend API (FastAPI)

```bash
cd backend
cp .env.example .env
# Ensure POSTGRES_* values in backend/.env match root .env
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API documentation is available at `http://localhost:8000/docs`.

### 3. Start Frontend (React + Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

- Central Office Dashboard: `http://localhost:5173/office`
- Demo Welding Station: `http://localhost:5173/station/demo`

### 4. Run Verification Checks

```bash
# Backend tests
cd backend && .venv/bin/pytest

# Frontend typecheck & production build
cd frontend && npm run build
```
