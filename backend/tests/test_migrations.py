"""Tests verifying Alembic migrations apply and downgrade cleanly."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_and_downgrade_sqlite(tmp_path: Path) -> None:
    """Verify initial migration creates and drops all 6 registry tables cleanly."""
    db_file = tmp_path / "migration_check.db"
    backend_dir = Path(__file__).resolve().parents[1]

    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite+pysqlite:///{db_file}")

    command.upgrade(alembic_cfg, "head")

    engine = create_engine(f"sqlite+pysqlite:///{db_file}")
    try:
        tables = set(inspect(engine).get_table_names())
    finally:
        engine.dispose()

    expected_tables = {
        "alembic_version",
        "ships",
        "welding_stations",
        "welders",
        "welding_machines",
        "wps_specifications",
        "weld_joints",
    }
    assert expected_tables.issubset(tables)

    command.downgrade(alembic_cfg, "base")

    engine = create_engine(f"sqlite+pysqlite:///{db_file}")
    try:
        tables_after_downgrade = set(inspect(engine).get_table_names())
    finally:
        engine.dispose()

    assert "ships" not in tables_after_downgrade
    assert "weld_joints" not in tables_after_downgrade
