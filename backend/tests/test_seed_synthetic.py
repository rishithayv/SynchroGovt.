"""Tests for deterministic synthetic data seeding, idempotency, and SHA-256 hash chains."""

import time
import pytest
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.application import Application, StageHistory
from app.models.audit_log import AuditLedger
from app.models.department import Department
from app.models.incident import IncidentTelemetry
from app.services.seed_synthetic import (
    TARGET_APPLICATION_COUNT,
    TARGET_AUDIT_COUNT,
    generate_application_seal,
    seed_database,
    verify_audit_hash_chain,
)


def test_seed_exact_record_counts(db_session: Session):
    """Verifies that seeding generates exactly 3,142 applications and 1,420 audit logs."""
    start_time = time.perf_counter()
    summary = seed_database(db_session, force=True)
    seed_duration = time.perf_counter() - start_time

    assert summary["status"] == "SEEDED_SUCCESSFULLY"
    assert summary["applications"] == TARGET_APPLICATION_COUNT
    assert summary["audit_ledger"] == TARGET_AUDIT_COUNT
    assert summary["departments"] == 4
    assert summary["incidents"] == 4

    # Direct database queries
    app_count = db_session.query(func.count(Application.id)).scalar()
    audit_count = db_session.query(func.count(AuditLedger.id)).scalar()
    dept_count = db_session.query(func.count(Department.id)).scalar()
    inc_count = db_session.query(func.count(IncidentTelemetry.id)).scalar()

    assert app_count == 3142
    assert audit_count == 1420
    assert dept_count == 4
    assert inc_count == 4

    print(f"\n[Seeding Benchmark] Seeded 3,142 apps & 1,420 audits in {seed_duration:.3f}s")


def test_seed_idempotency_on_repeated_runs(db_session: Session):
    """Verifies that running seed_database repeatedly does not duplicate records."""
    # First seed
    seed_database(db_session, force=True)

    # Second run without force
    summary_second = seed_database(db_session, force=False)
    assert summary_second["status"] == "SKIPPED_ALREADY_SEEDED"
    assert summary_second["applications"] == 3142
    assert summary_second["audit_ledger"] == 1420

    # Ensure counts remain exactly the same
    app_count = db_session.query(func.count(Application.id)).scalar()
    audit_count = db_session.query(func.count(AuditLedger.id)).scalar()
    assert app_count == 3142
    assert audit_count == 1420


def test_stage_history_referential_integrity(db_session: Session):
    """Verifies that every StageHistory references a valid application and has consistent transitions."""
    seed_database(db_session, force=True)

    # Check stage history presence
    total_stages = db_session.query(func.count(StageHistory.id)).scalar()
    assert total_stages > 3142, "Each application must have at least one stage history entry"

    # Verify sample application with multiple stages
    app = db_session.query(Application).filter(Application.current_stage != "01. SUBMITTED").first()
    assert app is not None
    assert len(app.stage_history) >= 2

    # Verify stage progression
    for i, hist in enumerate(app.stage_history):
        assert hist.application_id == app.id
        assert hist.entered_at is not None
        if i < len(app.stage_history) - 1:
            assert hist.status == "COMPLETED"
            assert hist.exited_at is not None
            assert hist.dwell_time_seconds > 0.0


def test_application_sha256_seal_integrity(db_session: Session):
    """Verifies that Application.sha256_seal accurately seals the application data."""
    seed_database(db_session, force=True)

    # Test random sample of 50 applications
    sample_apps = db_session.query(Application).limit(50).all()
    for app in sample_apps:
        expected_seal = generate_application_seal(
            app_id=app.id,
            applicant_alias=app.applicant_alias,
            service_type=app.service_type,
            submission_time=app.submission_time,
            sla_deadline=app.sla_deadline,
            jurisdiction=app.jurisdiction,
        )
        assert app.sha256_seal == expected_seal, f"Seal mismatch on {app.id}"


def test_audit_hash_chain_verification_and_tamper_detection(db_session: Session):
    """Verifies that the audit hash chain is unbroken and immediately catches simulated tampering."""
    seed_database(db_session, force=True)

    # 1. Verify clean chain passes
    is_valid, msg, verified_count = verify_audit_hash_chain(db_session)
    assert is_valid is True
    assert verified_count == 1420

    # 2. Simulate tampering on record 10
    tampered_entry = db_session.query(AuditLedger).filter(AuditLedger.id == "EVT-10010").first()
    assert tampered_entry is not None
    original_payload = tampered_entry.payload_json

    # Deliberately modify payload content to trigger tamper detection
    tampered_entry.payload_json = original_payload.replace("DEL-PROD-01", "TAMPERED_NODE_09")
    assert tampered_entry.payload_json != original_payload
    db_session.flush()

    # 3. Verify hash chain catches the tamper
    is_valid_after, tamper_msg, tamper_idx = verify_audit_hash_chain(db_session)
    assert is_valid_after is False
    assert "Tamper detected at record index 9 (ID: EVT-10010)" in tamper_msg


    # 4. Restore original payload
    tampered_entry.payload_json = original_payload
    db_session.flush()

    # 5. Verify chain is valid again
    is_valid_restored, _, _ = verify_audit_hash_chain(db_session)
    assert is_valid_restored is True
