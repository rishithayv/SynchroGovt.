"""Tests for SQLAlchemy models, relationships, foreign keys, and cascade deletion."""

from datetime import datetime, timezone, timedelta
import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.application import Application, StageHistory
from app.models.audit_log import AuditLedger
from app.models.incident import IncidentTelemetry
from app.models.department import Department


def test_create_and_query_application(db_session: Session):
    """Verifies that an Application record can be inserted and queried with all attributes."""
    now = datetime.now(timezone.utc)
    app = Application(
        id="SG-2025-8914",
        applicant_alias="R. K. Verma (Synthetic Non-PII)",
        service_type="Issuance of Income Certificate",
        department_id="dept_revenue",
        current_stage="03. REVENUE_VERIF",
        status="AT_RISK",
        submission_time=now,
        sla_deadline=now + timedelta(hours=24),
        sla_risk_score=78,
        assigned_officer="Manoj Swarup (Patwari Ward 4B)",
        jurisdiction="Central Delhi District, Civil Lines",
        sha256_seal="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    )
    db_session.add(app)
    db_session.flush()

    retrieved = db_session.get(Application, "SG-2025-8914")
    assert retrieved is not None
    assert retrieved.applicant_alias == "R. K. Verma (Synthetic Non-PII)"
    assert retrieved.sla_risk_score == 78
    assert retrieved.status == "AT_RISK"
    assert retrieved.department_id == "dept_revenue"
    assert retrieved.application_number == "SG-2025-8914"


def test_application_duplicate_id_raises_integrity_error(test_engine):
    """Verifies database-level primary key uniqueness constraint on Application.id across sessions."""
    from sqlalchemy.orm import sessionmaker

    SessionMaker = sessionmaker(bind=test_engine)
    now = datetime.now(timezone.utc)

    with SessionMaker() as s1:
        app1 = Application(
            id="SG-DUP-001",
            applicant_alias="Demo Citizen A",
            service_type="Issuance of Income Certificate",
            department_id="dept_revenue",
            current_stage="01. SUBMITTED",
            status="IN_PROGRESS",
            submission_time=now,
            sla_deadline=now + timedelta(hours=24),
            sla_risk_score=10,
            jurisdiction="Central Delhi",
            sha256_seal="hash_a",
        )
        s1.add(app1)
        s1.commit()

    with SessionMaker() as s2:
        app2 = Application(
            id="SG-DUP-001",  # duplicate primary key
            applicant_alias="Demo Citizen B",
            service_type="Issuance of Income Certificate",
            department_id="dept_revenue",
            current_stage="01. SUBMITTED",
            status="IN_PROGRESS",
            submission_time=now,
            sla_deadline=now + timedelta(hours=24),
            sla_risk_score=15,
            jurisdiction="Central Delhi",
            sha256_seal="hash_b",
        )
        s2.add(app2)
        with pytest.raises(IntegrityError):
            s2.commit()



def test_stage_history_relationship_and_cascade_delete(db_session: Session):
    """Verifies stage history relationship, progression order, and cascade deletion."""
    now = datetime.now(timezone.utc)
    app = Application(
        id="SG-CASCADE-001",
        applicant_alias="Ananya Deshmukh (Synthetic)",
        service_type="Commercial Trade Licence Renewal",
        department_id="dept_municipal",
        current_stage="02. DOCUMENT_VALIDATION",
        status="IN_PROGRESS",
        submission_time=now,
        sla_deadline=now + timedelta(hours=48),
        sla_risk_score=35,
        jurisdiction="Civil Lines Sub-Division",
        sha256_seal="sample_seal",
    )
    db_session.add(app)
    db_session.flush()

    s1 = StageHistory(
        application_id=app.id,
        stage_name="01. SUBMITTED",
        entered_at=now,
        exited_at=now + timedelta(minutes=45),
        dwell_time_seconds=2700.0,
        status="COMPLETED",
        notes="Automated intake validation passed",
    )
    s2 = StageHistory(
        application_id=app.id,
        stage_name="02. DOCUMENT_VALIDATION",
        entered_at=now + timedelta(minutes=45),
        status="CURRENT",
        notes="Under officer inspection",
    )
    db_session.add_all([s1, s2])
    db_session.flush()

    # Verify relationship navigation
    db_session.refresh(app)
    assert len(app.stage_history) == 2
    assert app.stage_history[0].stage_name == "01. SUBMITTED"
    assert app.stage_history[0].dwell_time_seconds == 2700.0
    assert app.stage_history[1].status == "CURRENT"

    # Verify cascade delete
    db_session.delete(app)
    db_session.flush()

    remaining_stages = (
        db_session.query(StageHistory)
        .filter(StageHistory.application_id == "SG-CASCADE-001")
        .all()
    )
    assert len(remaining_stages) == 0


def test_foreign_key_constraint_enforced(db_session: Session):
    """Verifies that inserting StageHistory with invalid application_id fails."""
    s = StageHistory(
        application_id="NON_EXISTENT_APP_ID",
        stage_name="01. SUBMITTED",
        entered_at=datetime.now(timezone.utc),
        status="CURRENT",
    )
    db_session.add(s)
    with pytest.raises(IntegrityError):
        db_session.flush()


def test_create_and_query_audit_ledger(db_session: Session):
    """Verifies creation and query of immutable AuditLedger records."""
    audit = AuditLedger(
        id="EVT-90412",
        timestamp=datetime.now(timezone.utc),
        actor_entity="Watchdog Orchestrator",
        actor_category="SERVICE",
        event_type="AUTO_RECOVERY_TRIGGERED",
        target_ref="SG-2025-8914",
        result_status="SUCCESS",
        execution_node="DEL-PROD-01",
        duration_ms=142.5,
        cryptographic_hash="a7f9208e39df11c34a2e556b9c02d184",
        payload_json='{"action": "SIGTERM_RESTART", "requeued_tasks": ["SG-2025-8819"]}',
    )
    db_session.add(audit)
    db_session.flush()

    retrieved = db_session.get(AuditLedger, "EVT-90412")
    assert retrieved is not None
    assert retrieved.actor_entity == "Watchdog Orchestrator"
    assert retrieved.event_type == "AUTO_RECOVERY_TRIGGERED"
    assert retrieved.execution_node == "DEL-PROD-01"
    assert retrieved.duration_ms == 142.5


def test_create_and_query_incident_telemetry(db_session: Session):
    """Verifies creation and query of IncidentTelemetry records."""
    incident = IncidentTelemetry(
        id="INC-4092",
        severity="HIGH",
        detected_anomaly="Revenue queue worker thread deadlock detected",
        operational_impact="Delayed desk processing for 14 active dossiers",
        automated_remedy="Automated container restart & task lease requeue (SIGTERM issued)",
        status="RESOLVED",
        mttr_seconds=8.4,
        timestamp=datetime.now(timezone.utc),
    )
    db_session.add(incident)
    db_session.flush()

    retrieved = db_session.get(IncidentTelemetry, "INC-4092")
    assert retrieved is not None
    assert retrieved.severity == "HIGH"
    assert retrieved.mttr_seconds == 8.4
    assert retrieved.status == "RESOLVED"


def test_create_and_query_department(db_session: Session):
    """Verifies Department entity capacity and status attributes."""
    dept = Department(
        id="dept_revenue",
        name="Revenue & Land Records",
        capacity_limit=1435,
        slowest_stage="03. REV_VERIF",
        status="warning",
    )
    db_session.add(dept)
    db_session.flush()

    retrieved = db_session.get(Department, "dept_revenue")
    assert retrieved is not None
    assert retrieved.name == "Revenue & Land Records"
    assert retrieved.capacity_limit == 1435
    assert retrieved.status == "warning"
