# SmartWeld AI — Architecture & Core Registry Domain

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
|  - /api/v1/health/{live,ready}    |
|  - /api/v1/{ships,stations,...}   |
|  - Structured JSON Logging        |
|  - Centralized Exception Handlers |
+-----------------+-----------------+
                  | SQLAlchemy 2.x + Alembic + psycopg
                  v
+-----------------------------------+
|  PostgreSQL 16 (Docker Volume)    |
|  - Bound to 127.0.0.1:5432        |
|  - Persistent volume: smartweld_pgdata
+-----------------------------------+
```

## Core Registry Domain Models (`backend/app/models/`)

All registry entities use UUID primary keys and timezone-aware UTC `created_at` / `updated_at` timestamps:

1. **`Ship` (`ships`)**: Unique `ship_code`, `name`, `project_description`, `status` (`PLANNED`, `ACTIVE`, `COMPLETED`, `ARCHIVED`).
2. **`WeldingStation` (`welding_stations`)**: Unique `station_code`, `name`, `location`, `is_enabled`, nullable `last_seen_at` (remains `null` until an authentic workstation heartbeat is received; registration never implies physical connectivity).
3. **`Welder` (`welders`)**: Unique `welder_code`, `name`, `qualification_reference`, `qualification_details`, `is_active`.
4. **`WeldingMachine` (`welding_machines`)**: Unique `machine_code`, `make`, `model`, `machine_type`, `calibration_certificate`, `calibration_due_at`, `calibration_notes`, `is_active`.
5. **`WPS` (`wps_specifications`)**: Unique `wps_code`, `revision`, `welding_process`, `base_material`, `filler_material`, `material_notes`, `thickness_min_mm`, `thickness_max_mm`, `is_approved`, `is_active`, and portable JSON `parameter_limits` storing configurable engineering units and `min`/`max` bounds.
6. **`WeldJoint` (`weld_joints`)**: `joint_code` (unique per `ship_id`), required `ship_id` and `wps_id` foreign keys, optional `station_id`, `welder_id`, `machine_id` foreign keys, `location`, `status`, `notes`, `accepted_by`, and `accepted_at`.

## Joint Lifecycle & Business Rules

- Every `WeldJoint` belongs to one `Ship` and references an active `WPS`.
- Assignments to `station_id`, `welder_id`, and `machine_id` are validated against existing, enabled/active records.
- Newly created joints start in `PLANNED`.
- Starting welding (`PLANNED` / `REWORK_REQUIRED` → `IN_PROGRESS`) requires an **ACTIVE** `Ship`, an **active and engineering-approved** `WPS`, a valid enabled `WeldingStation`, and a valid active `Welder`. `WeldingMachine` remains optional unless assigned, in which case it must reference an active machine.
- If a `PLANNED` joint already specifies a station, welder, or machine, starting welding with a mismatched assignment is rejected (`assignment_mismatch`).
- Reassigning `station_id`, `welder_id`, `machine_id`, or `wps_id` on an active (`IN_PROGRESS`) or post-weld (`WELDED`, `AWAITING_INSPECTION`) joint is rejected (`active_job_reassignment_forbidden`).
- Allowed lifecycle states: `PLANNED`, `IN_PROGRESS`, `WELDED`, `AWAITING_INSPECTION`, `ACCEPTED`, `REWORK_REQUIRED`, `REJECTED`.
- Final `ACCEPTED` transition requires an explicit inspector identifier in `accepted_by` (inspector-controlled decision, never an AI image prediction).
- Once `ACCEPTED` or `REJECTED`, a joint record is locked (`immutable_joint`) and cannot be modified through ordinary `PATCH` operations.
- Traceability records are preserved via `ARCHIVED` / `is_active=false` / `is_enabled=false` states rather than destructive hard deletes.

### Welding Machine Rules Requiring Engineering Approval

- `WeldingMachine.is_active` is strictly enforced during joint creation and welding start.
- `calibration_certificate` and `calibration_due_at` are currently stored as traceability metadata without hard-blocking transitions. Formal QA/engineering policy approval is required to define:
  1. Whether an expired `calibration_due_at` should hard-block `IN_PROGRESS` or trigger a supervisory warning.
  2. Any grace period or classification-society tolerance window around `calibration_due_at`.
  3. Whether `calibration_certificate` is mandatory for all machines or only specific welding processes/WPS categories.

## Database Migrations (Alembic)

Schema changes are managed strictly via Alembic (`backend/alembic/`) rather than implicit startup `create_all()` calls:

- `alembic/env.py` resolves `DATABASE_URL` / `POSTGRES_*` from `app.core.config.Settings` and registers all models via `app.models`.
- Initial revision `2b1868ed9644` (`initial registry tables`) creates all six core tables, indexes, check constraints, and foreign keys in a portable format tested on both PostgreSQL 16 and SQLite.

## Current Limitations (Task 006 Scope)

1. **No Live Telemetry or Hardware Drivers**: Arc voltage, current, wire feed, and gas flow channels are not connected to physical equipment or simulated streams.
2. **No Image Upload or AI Model**: Post-weld photograph storage and computer-vision inspection pipelines are deferred to later phases.
3. **Frontend Shell**: `/office` and `/station/demo` retain honest empty/not-implemented states until UI integration tasks connect them to the new registry endpoints.
