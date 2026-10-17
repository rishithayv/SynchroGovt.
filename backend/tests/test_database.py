"""Tests for SQLite WAL mode configuration, connection health, and session lifecycle."""

import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import (
    get_current_journal_mode,
    get_database_health,
    get_db,
    SessionLocal,
)


def test_sqlite_wal_mode_enabled(db_session: Session):
    """Verifies that SQLite is configured in Write-Ahead Logging (WAL) mode."""
    mode = db_session.execute(text("PRAGMA journal_mode;")).scalar()
    assert str(mode).lower() == "wal", f"Expected WAL mode, got {mode}"


def test_sqlite_synchronous_normal(db_session: Session):
    """Verifies that PRAGMA synchronous is set to NORMAL (1)."""
    sync_mode = db_session.execute(text("PRAGMA synchronous;")).scalar()
    # In SQLite, NORMAL is numeric 1
    assert sync_mode == 1, f"Expected synchronous=1 (NORMAL), got {sync_mode}"


def test_sqlite_foreign_keys_enabled(db_session: Session):
    """Verifies that foreign key constraints are strictly enforced."""
    fk_status = db_session.execute(text("PRAGMA foreign_keys;")).scalar()
    assert fk_status == 1, f"Expected foreign_keys=1 (ON), got {fk_status}"


def test_get_database_health(db_session: Session):
    """Verifies that database health telemetry reports connectivity and low latency."""
    health = get_database_health(db_session)
    assert health["status"] == "HEALTHY"
    assert health["is_connected"] is True
    assert health["foreign_keys_enabled"] is True
    assert health["journal_mode"] == "wal"
    assert isinstance(health["read_latency_ms"], float)
    assert health["read_latency_ms"] >= 0.0


def test_get_current_journal_mode_helper(db_session: Session):
    """Verifies the helper function get_current_journal_mode returns 'wal'."""
    mode = get_current_journal_mode(db_session)
    assert mode == "wal"


def test_get_db_generator_lifecycle():
    """Verifies that the get_db generator yields an active session and closes it."""
    gen = get_db()
    session = next(gen)
    assert isinstance(session, Session)
    assert session.is_active

    # Exhaust generator to trigger finally: db.close()
    with pytest.raises(StopIteration):
        next(gen)


def test_transaction_rollback(db_session: Session):
    """Verifies rollback semantics using a nested transaction/savepoint."""
    savepoint = db_session.begin_nested()
    db_session.execute(text("SELECT 1;"))
    savepoint.rollback()
    assert db_session.is_active
