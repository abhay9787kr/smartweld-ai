# Development Setup Guide

## Prerequisites

- **Python**: 3.12+ (tested on Python 3.12.16)
- **Node.js & npm**: Node.js `^20.19.0` or `>=22.12.0` (tested on Node.js 26.13.1 and npm 11.20.0)
- **Docker & Docker Compose**: Docker Desktop or Docker Engine with Compose v2

## 1. Environment Variables

No secrets are committed to source control. Copy each `.env.example` file before running services locally:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `POSTGRES_PASSWORD` in both `.env` and `backend/.env` to match a local development password.

## 2. Database (PostgreSQL via Docker Compose)

```bash
docker compose up -d
docker compose ps
```

PostgreSQL is bound strictly to `127.0.0.1:5432` and stores data in the named volume `smartweld_pgdata`. The Compose definition includes a `pg_isready` health check.

## 3. Backend (FastAPI)

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Inspect or create Alembic migrations:
```bash
cd backend
.venv/bin/alembic current
.venv/bin/alembic history
.venv/bin/alembic revision --autogenerate -m "describe change"
.venv/bin/alembic upgrade head
```

Verify endpoints:
- Liveness: `GET http://localhost:8000/api/v1/health/live`
- Readiness (checks PostgreSQL `SELECT 1`): `GET http://localhost:8000/api/v1/health/ready`
- Swagger UI: `http://localhost:8000/docs`

Run backend tests:
```bash
cd backend
.venv/bin/pytest
```

## 4. Frontend (React + Vite + TypeScript)

```bash
cd frontend
npm install
npm run dev
```

Verify production build and strict TypeScript checks:
```bash
cd frontend
npm run typecheck
npm run build
```
