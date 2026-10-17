"""Synthetic Data Seeding Service for SynchroGov Civic Operations Platform.

Seeds exactly:
- 3,142 synthetic civic applications (zero PII, reproducible deterministic generation).
- 1,420 immutable audit ledger entries with a SHA-256 cryptographic hash chain.
- Consistent stage histories adhering to the 6 statutory lifecycle stages.
- 4 department capacity baselines.
- Operational self-healing incidents.

Guarantees idempotency: running repeated times will not duplicate or corrupt records.
"""

import hashlib
import json
import random
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import SessionLocal, engine
from app.models.application import Application, StageHistory
from app.models.audit_log import AuditLedger
from app.models.department import Department
from app.models.incident import IncidentTelemetry
from app.services.deterministic_sla import calculate_sla_risk

# Target generation counts specified by the handoff specification
TARGET_APPLICATION_COUNT = 3142
TARGET_AUDIT_COUNT = 1420

# Canonical 6 statutory workflow stages
STAGES = [
    "01. SUBMITTED",
    "02. DOCUMENT_VALIDATION",
    "03. REVENUE_VERIFICATION",
    "04. APPROVAL",
    "05. CERTIFICATE_GENERATION",
    "06. COMPLETED",
]

# Standard departments configuration
DEPARTMENTS_DATA = [
    {
        "id": "dept_revenue",
        "name": "Revenue & Land Records",
        "capacity_limit": 1435,
        "slowest_stage": "03. REV_VERIF",
        "status": "warning",
    },
    {
        "id": "dept_municipal",
        "name": "Municipal Admin & Trade",
        "capacity_limit": 1516,
        "slowest_stage": "02. DOC_VALID",
        "status": "nominal",
    },
    {
        "id": "dept_transport",
        "name": "Transport & Fleet Licensing",
        "capacity_limit": 1200,
        "slowest_stage": "04. APPROVAL",
        "status": "nominal",
    },
    {
        "id": "dept_social",
        "name": "Social Welfare & Pensions",
        "capacity_limit": 980,
        "slowest_stage": "03. REV_VERIF",
        "status": "warning",
    },
]

SERVICES_BY_DEPT = {
    "dept_revenue": [
        ("Issuance of Income Certificate", 24.0),
        ("Residence & Domicile Certificate", 48.0),
        ("Agricultural Land Mutation", 72.0),
    ],
    "dept_municipal": [
        ("Commercial Trade Licence Renewal", 72.0),
        ("Building Plan Sanction Permit", 96.0),
        ("Birth & Vital Record Registration", 24.0),
    ],
    "dept_transport": [
        ("Permanent Driving Licence Endorsement", 36.0),
        ("Commercial Vehicle Fitness Renewal", 48.0),
    ],
    "dept_social": [
        ("Senior Citizen Pension Disbursement", 48.0),
        ("Disability Assistance Grant Ingestion", 72.0),
    ],
}

JURISDICTIONS = [
    "Central Delhi District, Tehsil Kotwali",
    "Central Delhi District, Civil Lines Sub-Division",
    "North Delhi District, Model Town Sub-Division",
    "South Delhi District, Saket Sub-Division",
    "New Delhi District, Connaught Place Ward 14",
    "East Delhi District, Preet Vihar Sub-Division",
]

OFFICERS = [
    "Manoj Swarup (Patwari ID: DEL-PW-8812)",
    "Priyanka Sen (Assistant Collector ID: DEL-AC-104)",
    "Harish Chand (Tehsildar Ward 4B)",
    "Deepak Mehra (Revenue Officer ID: DEL-RO-402)",
    "Sunita Sharma (Trade Licensing Officer ID: DEL-TLO-19)",
    "Alok Nath (Transport Inspector ID: DEL-TI-08)",
]

# Explicitly synthetic non-PII name combinations
FIRST_NAMES = [
    "Aarav", "Rohan", "Ananya", "Vikram", "Priya", "Sunita", "Rajesh", 
    "Amit", "Pooja", "Suresh", "Meera", "Kavita", "Sanjay", "Neha", "Arjun"
]
LAST_NAMES = [
    "Verma", "Sharma", "Deshmukh", "Patel", "Gupta", "Singh", "Rao", 
    "Chopra", "Malhotra", "Reddy", "Banerjee", "Bhatt", "Nair", "Iyer"
]

INCIDENTS_DATA = [
    {
        "id": "INC-4092",
        "severity": "HIGH",
        "detected_anomaly": "Revenue queue worker thread deadlock detected",
        "operational_impact": "Delayed desk processing for 14 active dossiers",
        "automated_remedy": "Automated container restart & task lease requeue (SIGTERM issued)",
        "status": "RESOLVED",
        "mttr_seconds": 8.4,
        "hours_ago": 3.5,
    },
    {
        "id": "INC-4093",
        "severity": "MEDIUM",
        "detected_anomaly": "Municipal document OCR throughput degraded by 35%",
        "operational_impact": "Backlog accumulation in ward 14 queue (+120 items)",
        "automated_remedy": "Dynamic thread allocation boost (+4 worker threads)",
        "status": "RESOLVED",
        "mttr_seconds": 12.1,
        "hours_ago": 7.2,
    },
    {
        "id": "INC-4094",
        "severity": "LOW",
        "detected_anomaly": "Minor WAL checkpoint sync latency jitter (>15ms)",
        "operational_impact": "Transient read delay on telemetry dashboards",
        "automated_remedy": "Checkpoint cycle flushed to disk safely with synchronous PRAGMA",
        "status": "RESOLVED",
        "mttr_seconds": 2.3,
        "hours_ago": 14.0,
    },
    {
        "id": "INC-4095",
        "severity": "CRITICAL",
        "detected_anomaly": "Transport licensing gateway pool starvation (98% socket exhaustion)",
        "operational_impact": "Citizen intake timeouts on commercial fleet renewals",
        "automated_remedy": "Autonomous pool recycle & circuit-breaker rerouting to reserve node DEL-PROD-02",
        "status": "RESOLVED",
        "mttr_seconds": 6.8,
        "hours_ago": 26.5,
    },
]


def format_canonical_timestamp(ts: datetime) -> str:
    """Formats datetime into UTC canonical ISO string for cryptographic hashing."""
    return ts.strftime("%Y-%m-%dT%H:%M:%SZ")


def generate_application_seal(
    app_id: str,
    applicant_alias: str,
    service_type: str,
    submission_time: datetime,
    sla_deadline: datetime,
    jurisdiction: str,
) -> str:
    """Calculates canonical SHA-256 seal for an application."""
    canonical_str = (
        f"{app_id}|{applicant_alias}|{service_type}|"
        f"{format_canonical_timestamp(submission_time)}|"
        f"{format_canonical_timestamp(sla_deadline)}|{jurisdiction}"
    )
    return hashlib.sha256(canonical_str.encode("utf-8")).hexdigest()


def calculate_audit_hash(
    prev_hash: str,
    event_id: str,
    timestamp: datetime,
    actor_entity: str,
    event_type: str,
    payload_json: str,
) -> str:
    """Generates a cryptographic hash chaining to the previous audit entry."""
    chain_payload = (
        f"{prev_hash}|{event_id}|{format_canonical_timestamp(timestamp)}|"
        f"{actor_entity}|{event_type}|{payload_json}"
    )
    return hashlib.sha256(chain_payload.encode("utf-8")).hexdigest()



def verify_audit_hash_chain(session: Session) -> Tuple[bool, str, int]:
    """Verifies the unbroken cryptographic hash chain of the entire audit ledger.

    Returns:
    --------
    (is_valid: bool, reason: str, verified_count: int)
    """
    records = session.query(AuditLedger).order_by(AuditLedger.id.asc()).all()
    if not records:
        return True, "Audit ledger is empty", 0

    GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000"
    prev_hash = GENESIS_HASH

    for idx, rec in enumerate(records):
        expected_hash = calculate_audit_hash(
            prev_hash=prev_hash,
            event_id=rec.id,
            timestamp=rec.timestamp,
            actor_entity=rec.actor_entity,
            event_type=rec.event_type,
            payload_json=rec.payload_json,
        )
        if rec.cryptographic_hash != expected_hash:
            return (
                False,
                f"Tamper detected at record index {idx} (ID: {rec.id}). Stored hash {rec.cryptographic_hash[:12]}... does not match calculated {expected_hash[:12]}...",
                idx,
            )
        prev_hash = rec.cryptographic_hash

    return True, f"Successfully verified unbroken hash chain across {len(records)} audit entries.", len(records)


def seed_database(session: Session, force: bool = False) -> Dict[str, int]:
    """Deterministically populates the database with synthetic data.

    Guarantees:
    - 3,142 applications
    - 1,420 audit ledger entries
    - Department baselines & incidents
    - Idempotent: does not duplicate or corrupt existing records
    """
    app_count = session.query(func.count(Application.id)).scalar() or 0
    audit_count = session.query(func.count(AuditLedger.id)).scalar() or 0

    if not force and app_count >= TARGET_APPLICATION_COUNT and audit_count >= TARGET_AUDIT_COUNT:
        return {
            "status": "SKIPPED_ALREADY_SEEDED",
            "applications": app_count,
            "audit_ledger": audit_count,
            "departments": session.query(func.count(Department.id)).scalar() or 0,
            "incidents": session.query(func.count(IncidentTelemetry.id)).scalar() or 0,
        }

    if force:
        session.query(StageHistory).delete()
        session.query(Application).delete()
        session.query(AuditLedger).delete()
        session.query(IncidentTelemetry).delete()
        session.query(Department).delete()
        session.flush()

    # Deterministic pseudo-random generator with fixed seed
    rng = random.Random(42)
    base_time = datetime(2025, 5, 14, 12, 0, 0, tzinfo=timezone.utc)


    # 1. Seed Departments
    for dept_dict in DEPARTMENTS_DATA:
        existing = session.get(Department, dept_dict["id"])
        if not existing:
            dept = Department(**dept_dict)
            session.add(dept)
    session.flush()

    # 2. Seed Incidents
    for inc_dict in INCIDENTS_DATA:
        existing = session.get(IncidentTelemetry, inc_dict["id"])
        if not existing:
            inc_time = base_time - timedelta(hours=inc_dict["hours_ago"])
            inc = IncidentTelemetry(
                id=inc_dict["id"],
                severity=inc_dict["severity"],
                detected_anomaly=inc_dict["detected_anomaly"],
                operational_impact=inc_dict["operational_impact"],
                automated_remedy=inc_dict["automated_remedy"],
                status=inc_dict["status"],
                mttr_seconds=inc_dict["mttr_seconds"],
                timestamp=inc_time,
            )
            session.add(inc)
    session.flush()

    # 3. Seed 3,142 Applications & Stage Histories
    dept_ids = [d["id"] for d in DEPARTMENTS_DATA]
    dept_capacities = {d["id"]: d["capacity_limit"] for d in DEPARTMENTS_DATA}

    new_apps: List[Application] = []
    new_stages: List[StageHistory] = []

    # Map existing app IDs to avoid primary key collisions on partial seed
    existing_app_ids = set(
        session.query(Application.id).filter(
            Application.id.like("SG-2025-%")
        ).all()
    )
    existing_app_ids = {item[0] for item in existing_app_ids}

    for i in range(TARGET_APPLICATION_COUNT):
        app_num = 1001 + i
        app_id = f"SG-2025-{app_num}"
        if app_id in existing_app_ids:
            continue

        dept_id = rng.choice(dept_ids)
        service_tuple = rng.choice(SERVICES_BY_DEPT[dept_id])
        service_name = service_tuple[0]
        total_sla_hours = service_tuple[1]

        applicant_name = (
            f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)} (Synthetic Non-PII)"
        )
        jurisdiction = rng.choice(JURISDICTIONS)
        officer = rng.choice(OFFICERS)

        # Stagger submissions over past 7 days
        hours_ago = rng.uniform(0.5, 120.0)
        submission_time = base_time - timedelta(hours=hours_ago)
        sla_deadline = submission_time + timedelta(hours=total_sla_hours)

        # Stage progression (0 to 5)
        # Weight towards intermediate stages for realistic operational telemetry
        stage_idx = rng.choices([0, 1, 2, 3, 4, 5], weights=[0.12, 0.22, 0.32, 0.16, 0.08, 0.10])[0]
        current_stage = STAGES[stage_idx]

        # Calculate deterministic stage dwell time
        stage_limit = total_sla_hours / 5.0
        elapsed_stage_hours = rng.uniform(0.1, stage_limit * 1.6)

        # Desk queue depth simulation
        simulated_queue = rng.uniform(20.0, 180.0)
        avg_capacity = dept_capacities[dept_id] / 10.0

        wait_delta = max(0.0, (hours_ago - total_sla_hours) / total_sla_hours) if hours_ago > total_sla_hours else 0.0

        # Calculate exact deterministic SLA score
        assessment = calculate_sla_risk(
            stage_dwell_time=elapsed_stage_hours,
            sla_limit=stage_limit,
            queue_depth=simulated_queue,
            average_capacity=avg_capacity,
            citizen_wait_delta=wait_delta,
            dossier_id=app_id,
            service_name=service_name,
        )

        if stage_idx == 5:
            status = "COMPLETED"
            sla_risk_score = 0
        elif assessment.risk_score >= 85 or base_time > sla_deadline:
            status = "BREACHED"
            sla_risk_score = assessment.risk_score
        elif assessment.risk_score >= 65:
            status = "AT_RISK"
            sla_risk_score = assessment.risk_score
        else:
            status = "IN_PROGRESS"
            sla_risk_score = assessment.risk_score

        sha_seal = generate_application_seal(
            app_id=app_id,
            applicant_alias=applicant_name,
            service_type=service_name,
            submission_time=submission_time,
            sla_deadline=sla_deadline,
            jurisdiction=jurisdiction,
        )

        app_obj = Application(
            id=app_id,
            applicant_alias=applicant_name,
            service_type=service_name,
            department_id=dept_id,
            current_stage=current_stage,
            status=status,
            submission_time=submission_time,
            sla_deadline=sla_deadline,
            sla_risk_score=sla_risk_score,
            assigned_officer=officer,
            jurisdiction=jurisdiction,
            sha256_seal=sha_seal,
            created_at=submission_time,
        )
        new_apps.append(app_obj)

        # Generate Stage Histories for stages up to current stage
        curr_time_cursor = submission_time
        for s_i in range(stage_idx + 1):
            st_name = STAGES[s_i]
            if s_i < stage_idx:
                step_dwell = rng.uniform(1800.0, 14400.0)  # 30m to 4h
                st_exit = curr_time_cursor + timedelta(seconds=step_dwell)
                st_hist = StageHistory(
                    application_id=app_id,
                    stage_name=st_name,
                    entered_at=curr_time_cursor,
                    exited_at=st_exit,
                    dwell_time_seconds=step_dwell,
                    status="COMPLETED",
                    notes="Statutory verification completed",
                )
                curr_time_cursor = st_exit
            else:
                # Active current stage
                st_hist = StageHistory(
                    application_id=app_id,
                    stage_name=st_name,
                    entered_at=curr_time_cursor,
                    exited_at=base_time if stage_idx == 5 else None,
                    dwell_time_seconds=elapsed_stage_hours * 3600.0,
                    status="COMPLETED" if stage_idx == 5 else "CURRENT",
                    notes="Pending final disposition" if stage_idx != 5 else "Certificate issued",
                )
            new_stages.append(st_hist)

    if new_apps:
        session.bulk_save_objects(new_apps)
        session.bulk_save_objects(new_stages)
        session.flush()

    # 4. Seed 1,420 Immutable Audit Entries with Hash Chain
    existing_audit_ids = set(
        session.query(AuditLedger.id).filter(
            AuditLedger.id.like("EVT-%")
        ).all()
    )
    existing_audit_ids = {item[0] for item in existing_audit_ids}

    GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000"
    prev_hash = GENESIS_HASH

    new_audits: List[AuditLedger] = []
    audit_events_templates = [
        ("Watchdog Orchestrator", "SERVICE", "AUTO_RECOVERY_TRIGGERED", "SUCCESS"),
        ("Citizen Intake Gateway", "CITIZEN", "SYNTHETIC_INTAKE_SUBMITTED", "SUCCESS"),
        ("Patwari Desk DEL-PW-8812", "OFFICER", "STAGE_TRANSITION", "SUCCESS"),
        ("Heuristic Classifier Node", "SERVICE", "SLA_RISK_EVALUATION", "TRIGGERED"),
        ("Sub-Divisional Magistrate", "OFFICER", "EXPEDITE_PRIORITY_APPLIED", "SUCCESS"),
        ("Health Watchdog Daemon", "SERVICE", "HEALTH_HEURISTIC_CHECK", "SUCCESS"),
    ]

    for j in range(TARGET_AUDIT_COUNT):
        event_num = 10001 + j
        event_id = f"EVT-{event_num}"
        if event_id in existing_audit_ids:
            continue

        tmpl = rng.choice(audit_events_templates)
        actor_entity = tmpl[0]
        actor_category = tmpl[1]
        event_type = tmpl[2]
        result_status = tmpl[3]

        app_ref = f"SG-2025-{rng.randint(1001, 1001 + TARGET_APPLICATION_COUNT - 1)}"
        evt_time = base_time - timedelta(minutes=(TARGET_AUDIT_COUNT - j) * 4.5)
        duration = round(rng.uniform(12.0, 340.0), 2)

        payload_obj = {
            "event_id": event_id,
            "target_ref": app_ref,
            "action": event_type,
            "duration_ms": duration,
            "node": "DEL-PROD-01",
            "context": "Autonomous civic reliability telemetry",
        }
        payload_json = json.dumps(payload_obj, sort_keys=True)

        chain_hash = calculate_audit_hash(
            prev_hash=prev_hash,
            event_id=event_id,
            timestamp=evt_time,
            actor_entity=actor_entity,
            event_type=event_type,
            payload_json=payload_json,
        )
        prev_hash = chain_hash

        audit_entry = AuditLedger(
            id=event_id,
            timestamp=evt_time,
            actor_entity=actor_entity,
            actor_category=actor_category,
            event_type=event_type,
            target_ref=app_ref,
            result_status=result_status,
            execution_node="DEL-PROD-01",
            duration_ms=duration,
            cryptographic_hash=chain_hash,
            payload_json=payload_json,
        )
        new_audits.append(audit_entry)

    if new_audits:
        session.bulk_save_objects(new_audits)
        session.flush()

    session.commit()

    total_apps = session.query(func.count(Application.id)).scalar() or 0
    total_audits = session.query(func.count(AuditLedger.id)).scalar() or 0
    total_stages = session.query(func.count(StageHistory.id)).scalar() or 0

    return {
        "status": "SEEDED_SUCCESSFULLY",
        "applications": total_apps,
        "stage_histories": total_stages,
        "audit_ledger": total_audits,
        "departments": session.query(func.count(Department.id)).scalar() or 0,
        "incidents": session.query(func.count(IncidentTelemetry.id)).scalar() or 0,
    }


if __name__ == "__main__":
    from app.models.base import Base

    print("Initializing SQLite schema...")
    Base.metadata.create_all(bind=engine)

    session = SessionLocal()
    try:
        print("Starting deterministic synthetic seeding...")
        result = seed_database(session, force=True)
        print("Seeding completed successfully:")
        print(json.dumps(result, indent=2))

        print("\nVerifying audit cryptographic hash chain...")
        is_valid, msg, count = verify_audit_hash_chain(session)
        print(f"Hash Chain Status: {'VALID' if is_valid else 'FAILED'}")
        print(f"Details: {msg}")
    finally:
        session.close()

