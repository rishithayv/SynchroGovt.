"""Pytest fixtures for SynchroGov backend tests."""

import os
import tempfile
from collections.abc import Generator
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import get_db
from app.main import app
from app.models.base import Base
from app.models.application import Application, StageHistory
from app.models.audit_log import AuditLedger
from app.models.incident import IncidentTelemetry
from app.models.department import Department
from app.services.seed_synthetic import seed_database


@pytest.fixture(scope="session")
def sqlite_test_db_path():
    """Provides a temporary SQLite file path for WAL mode testing."""
    with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
        path = f.name
    yield path
    # Cleanup file and auxiliary WAL/SHM files
    for p in [path, f"{path}-wal", f"{path}-shm"]:
        if os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass


@pytest.fixture(scope="session")
def test_engine(sqlite_test_db_path):
    """Creates a test engine configured with SQLite WAL pragmas."""
    url = f"sqlite:///{sqlite_test_db_path}"
    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode = WAL;")
        cursor.execute("PRAGMA synchronous = NORMAL;")
        cursor.execute("PRAGMA foreign_keys = ON;")
        cursor.execute("PRAGMA busy_timeout = 5000;")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def db_session(test_engine) -> Generator[Session, None, None]:
    """Yields a database session wrapped in a transaction, rolling back after test."""
    connection = test_engine.connect()
    transaction = connection.begin()
    SessionMaker = sessionmaker(bind=connection, autocommit=False, autoflush=False)
    session = SessionMaker()

    yield session

    session.close()
    if transaction.is_active:
        transaction.rollback()
    connection.close()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provides a TestClient with get_db overridden to use the transactional test session."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def seeded_client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provides a TestClient with a freshly seeded database inside the transaction."""
    seed_database(db_session, force=True)

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
