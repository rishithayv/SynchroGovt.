"""Database connectivity, SQLite WAL configuration, and session management.

Provides:
- Thread-safe SQLAlchemy Engine with SQLite WAL Pragmas
- SessionLocal factory and get_db dependency
- Health check and journal mode inspection utilities
"""

import time
from collections.abc import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import DATABASE_URL

# Connect arguments: SQLite requires check_same_thread=False for multi-threaded FastAPI workers
is_sqlite = DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)


@event.listens_for(engine, "connect")
def configure_sqlite_connection(dbapi_connection, connection_record):
    """Enforces SQLite WAL mode, foreign keys, synchronous=NORMAL, and busy_timeout."""
    if is_sqlite:
        cursor = dbapi_connection.cursor()
        try:
            # WAL (Write-Ahead Logging) enables non-blocking concurrent reads during writes
            cursor.execute("PRAGMA journal_mode = WAL;")
            cursor.execute("PRAGMA synchronous = NORMAL;")
            cursor.execute("PRAGMA foreign_keys = ON;")
            cursor.execute("PRAGMA busy_timeout = 5000;")
        finally:
            cursor.close()


SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency for scoped database sessions with guaranteed cleanup."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_journal_mode(session: Session = None) -> str:
    """Queries and returns the current SQLite journal mode (e.g. 'wal' or 'memory')."""
    if not is_sqlite:
        return "not_sqlite"

    own_session = False
    if session is None:
        session = SessionLocal()
        own_session = True

    try:
        result = session.execute(text("PRAGMA journal_mode;")).scalar()
        return str(result).lower() if result else "unknown"
    finally:
        if own_session:
            session.close()


def get_database_health(session: Session = None) -> dict:
    """Performs an active database ping and reports SQLite telemetry and latency."""
    own_session = False
    if session is None:
        session = SessionLocal()
        own_session = True

    start_time = time.perf_counter()
    try:
        session.execute(text("SELECT 1;"))
        latency_ms = (time.perf_counter() - start_time) * 1000.0

        journal_mode = get_current_journal_mode(session) if is_sqlite else "n/a"
        foreign_keys_on = False
        if is_sqlite:
            fk_status = session.execute(text("PRAGMA foreign_keys;")).scalar()
            foreign_keys_on = bool(fk_status == 1)

        return {
            "status": "HEALTHY",
            "is_connected": True,
            "read_latency_ms": round(latency_ms, 3),
            "journal_mode": journal_mode,
            "foreign_keys_enabled": foreign_keys_on,
            "engine": "sqlite" if is_sqlite else "postgresql",
        }
    except Exception as exc:
        latency_ms = (time.perf_counter() - start_time) * 1000.0
        return {
            "status": "DEGRADED",
            "is_connected": False,
            "read_latency_ms": round(latency_ms, 3),
            "error": str(exc),
        }
    finally:
        if own_session:
            session.close()
