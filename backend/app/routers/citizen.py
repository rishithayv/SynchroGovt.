"""Citizen Application Tracking & Submission Simulation Router (Section 4.3)."""

from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.application import Application, StageHistory
from app.schemas.citizen import (
    CitizenSimulateSubmissionRequest,
    CitizenSimulateSubmissionResponse,
    CitizenTrackingResponse,
    VerificationSeal,
)
from app.services.audit_service import append_audit_event
from app.services.seed_synthetic import generate_application_seal

router = APIRouter(prefix="/citizen", tags=["Citizen"])

STAGE_PROGRESS = {
    "01. SUBMITTED": 15,
    "02. DOCUMENT_VALIDATION": 35,
    "03. REVENUE_VERIFICATION": 55,
    "04. APPROVAL": 75,
    "05. CERTIFICATE_GENERATION": 90,
    "06. COMPLETED": 100,
}


@router.get("/track/{reference_id}", response_model=CitizenTrackingResponse)
def track_citizen_application(reference_id: str, db: Session = Depends(get_db)):
    """Lookup synthetic public tracking record with zero real PII exposure."""
    app = db.get(Application, reference_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application reference {reference_id} not found in public registry",
        )

    # Progress calculation
    progress = STAGE_PROGRESS.get(app.current_stage, 50)

    # Human-formatted dates
    sub_date = app.submission_time.strftime("%d %b %Y, %I:%M %p")
    now = datetime.now(timezone.utc)
    deadline = app.sla_deadline.replace(tzinfo=timezone.utc) if app.sla_deadline.tzinfo is None else app.sla_deadline

    if app.status == "COMPLETED":
        est_disposition = "Completed — Digital Certificate Verified"
    elif now > deadline:
        overdue_h = int((now - deadline).total_seconds() // 3600)
        est_disposition = f"{overdue_h}h overdue — Expedited self-healing review active"
    else:
        left_h = int((deadline - now).total_seconds() // 3600)
        left_m = int(((deadline - now).total_seconds() % 3600) // 60)
        est_disposition = f"{left_h}h {left_m}m remaining"

    # Self-healing operational status
    if app.status == "AT_RISK":
        self_heal_msg = "Self-Healing Notice: Dynamic load balancer has reprioritized dossier desk queue."
    elif app.status == "BREACHED":
        self_heal_msg = "Supervisor Escalation: Statutory breach flag active; autonomous reallocation initiated."
    else:
        self_heal_msg = "Nominal: Automated intake and OCR verification cleared without officer intervention."

    seal = VerificationSeal(
        token_id=f"QX-9982-SYNCHRO-NODE-DEL#0x{app.sha256_seal[:13]}",
        hash_status="SHA256:VALID",
        issued_by="DEL-NODE-SIG",
    )

    return CitizenTrackingResponse(
        reference_id=app.id,
        service_title=app.service_type,
        applicant_alias=app.applicant_alias,
        submission_date=sub_date,
        statutory_sla="Standard (48h Statutory SLA)",
        current_stage=app.current_stage,
        estimated_disposition=est_disposition,
        progress_percentage=progress,
        self_healing_status=self_heal_msg,
        verification_seal=seal,
    )


@router.post("/simulate-submission", response_model=CitizenSimulateSubmissionResponse, status_code=status.HTTP_201_CREATED)
def simulate_submission(req: CitizenSimulateSubmissionRequest, db: Session = Depends(get_db)):
    """Simulates a citizen submission for demo purposes (Zero PII stored)."""
    if not req.is_synthetic_acknowledged:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Must acknowledge that this is a synthetic demonstration with zero real personal data",
        )

    # Department classification
    service_lower = req.service_type.lower()
    if "trade" in service_lower or "building" in service_lower or "licence" in service_lower:
        dept_id = "dept_municipal"
    elif "driving" in service_lower or "vehicle" in service_lower or "transport" in service_lower:
        dept_id = "dept_transport"
    elif "pension" in service_lower or "welfare" in service_lower:
        dept_id = "dept_social"
    else:
        dept_id = "dept_revenue"

    now = datetime.now(timezone.utc)
    sla_hours = 48.0
    sla_deadline = now + timedelta(hours=sla_hours)

    # Generate sequential unique reference ID
    total_apps = db.query(func.count(Application.id)).scalar() or 0
    ref_id = f"SG-2025-{5001 + total_apps}"

    sha_seal = generate_application_seal(
        app_id=ref_id,
        applicant_alias=req.applicant_alias,
        service_type=req.service_type,
        submission_time=now,
        sla_deadline=sla_deadline,
        jurisdiction=req.administrative_jurisdiction,
    )

    new_app = Application(
        id=ref_id,
        applicant_alias=req.applicant_alias,
        service_type=req.service_type,
        department_id=dept_id,
        current_stage="01. SUBMITTED",
        status="IN_PROGRESS",
        submission_time=now,
        sla_deadline=sla_deadline,
        sla_risk_score=15,
        assigned_officer="Patwari Desk DEL-PW-8812",
        jurisdiction=req.administrative_jurisdiction,
        sha256_seal=sha_seal,
        created_at=now,
    )
    db.add(new_app)

    # Add initial stage history
    stage_hist = StageHistory(
        application_id=ref_id,
        stage_name="01. SUBMITTED",
        entered_at=now,
        exited_at=None,
        dwell_time_seconds=0.0,
        status="CURRENT",
        notes="Payload validated and ingested through Citizen Demo Gateway",
    )
    db.add(stage_hist)

    # Append to immutable audit ledger within transaction
    append_audit_event(
        session=db,
        actor_entity="Citizen Intake Gateway",
        actor_category="CITIZEN",
        event_type="SYNTHETIC_INTAKE_SUBMITTED",
        target_ref=ref_id,
        result_status="SUCCESS",
        payload_dict={
            "application_id": ref_id,
            "service_type": req.service_type,
            "jurisdiction": req.administrative_jurisdiction,
            "attachment": req.mock_document_name,
            "sha256_seal": sha_seal,
        },
        duration_ms=18.4,
    )

    db.commit()

    return CitizenSimulateSubmissionResponse(
        success=True,
        generated_reference_id=ref_id,
        assigned_stage="01. APPLICATION_SUBMITTED",
        intake_hash=sha_seal,
        disclaimer="Fictional demonstration record. Zero PII stored.",
    )
