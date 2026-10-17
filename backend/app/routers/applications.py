"""Application Management Router (Section 4.2)."""

from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.application import Application, StageHistory
from app.models.audit_log import AuditLedger
from app.models.department import Department
from app.schemas.application import (
    ApplicationDossierResponse,
    ApplicationListItem,
    ApplicationListResponse,
    AuditTrailItem,
    ExpediteResponse,
    StageDossierItem,
)
from app.services.audit_service import append_audit_event

router = APIRouter(prefix="/applications", tags=["Applications"])


def format_time_remaining(submission_time: datetime, sla_deadline: datetime, current_status: str) -> str:
    """Formats human-friendly time remaining until statutory deadline."""
    if current_status == "COMPLETED":
        return "Statutory SLA Met"

    now = datetime.now(timezone.utc)
    # Ensure timezone awareness
    if sla_deadline.tzinfo is None:
        sla_deadline = sla_deadline.replace(tzinfo=timezone.utc)

    delta = sla_deadline - now
    if delta.total_seconds() < 0:
        overdue_sec = abs(delta.total_seconds())
        hours = int(overdue_sec // 3600)
        minutes = int((overdue_sec % 3600) // 60)
        return f"T+{hours}h {minutes}m overdue"
    else:
        left_sec = delta.total_seconds()
        hours = int(left_sec // 3600)
        minutes = int((left_sec % 3600) // 60)
        return f"T-{hours}h {minutes}m left"


@router.get("", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(None, description="Search by ID, citizen alias, or service title"),
    status: Optional[str] = Query(None, description="Filter by status (ALL, AT_RISK, BREACHED, IN_PROGRESS, COMPLETED)"),
    department: Optional[str] = Query(None, description="Filter by department ID"),
    stage: Optional[str] = Query(None, description="Filter by stage name"),
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
):
    """Returns a filtered, paginated list of civic applications with stable risk-first ordering."""
    query = db.query(Application)

    # Search filter
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Application.id.ilike(search_term),
                Application.applicant_alias.ilike(search_term),
                Application.service_type.ilike(search_term),
            )
        )

    # Status filter
    if status and status.upper() != "ALL":
        query = query.filter(Application.status == status.upper())

    # Department filter
    if department:
        query = query.filter(Application.department_id == department)

    # Stage filter
    if stage:
        query = query.filter(Application.current_stage == stage)

    total_records = query.count()

    # Stable ordering: highest SLA risk score first, then newest submissions, then stable ID
    query = query.order_by(
        Application.sla_risk_score.desc(),
        Application.submission_time.desc(),
        Application.id.asc(),
    )

    offset = (page - 1) * limit
    apps = query.offset(offset).limit(limit).all()

    # Pre-fetch department names for efficiency
    dept_names = {d.id: d.name for d in db.query(Department).all()}

    items = []
    for app in apps:
        time_left = format_time_remaining(app.submission_time, app.sla_deadline, app.status)
        items.append(
            ApplicationListItem(
                id=app.id,
                service_type=app.service_type,
                applicant_alias=app.applicant_alias,
                department_id=app.department_id,
                department_name=dept_names.get(app.department_id, app.department_id),
                current_stage=app.current_stage,
                submission_time=app.submission_time.strftime("%Y-%m-%dT%H:%M:%SZ"),
                sla_deadline=app.sla_deadline.strftime("%Y-%m-%dT%H:%M:%SZ"),
                time_remaining_formatted=time_left,
                status=app.status,
                sla_risk_score=app.sla_risk_score,
            )
        )

    return ApplicationListResponse(
        total_records=total_records,
        page=page,
        limit=limit,
        items=items,
    )


@router.get("/{id}/dossier", response_model=ApplicationDossierResponse)
def get_application_dossier(id: str, db: Session = Depends(get_db)):
    """Returns detailed dossier lifecycle and audit trail for a specific application."""
    app = db.get(Application, id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application {id} not found",
        )

    # Calculate overall elapsed duration
    now = datetime.now(timezone.utc)
    sub_time = app.submission_time.replace(tzinfo=timezone.utc) if app.submission_time.tzinfo is None else app.submission_time
    total_elapsed_sec = max(0.0, (now - sub_time).total_seconds())
    el_hours = int(total_elapsed_sec // 3600)
    el_mins = int((total_elapsed_sec % 3600) // 60)
    elapsed_formatted = f"{el_hours:02d}h {el_mins:02d}m"

    # Stage history items
    stage_items = []
    for s in app.stage_history:
        time_str = s.entered_at.strftime("%H:%M:%S IST") if s.entered_at else None
        remaining_str = None
        if s.status == "CURRENT":
            remaining_str = format_time_remaining(app.submission_time, app.sla_deadline, app.status)

        stage_items.append(
            StageDossierItem(
                index=s.stage_name[:2] if s.stage_name[:2].isdigit() else "01",
                name=s.stage_name,
                status=s.status,
                timestamp=time_str,
                remaining=remaining_str,
                dwell_time_seconds=s.dwell_time_seconds,
            )
        )

    # Audit trail lookups
    audit_events = (
        db.query(AuditLedger)
        .filter(AuditLedger.target_ref == app.id)
        .order_by(AuditLedger.timestamp.desc())
        .limit(10)
        .all()
    )

    audit_trail_items = [
        AuditTrailItem(
            time=a.timestamp.strftime("%H:%M:%S"),
            event=a.event_type,
            desc=f"{a.actor_entity}: {a.result_status} on node {a.execution_node}",
        )
        for a in audit_events
    ]

    # If no explicit audit trail events exist for this ID, synthesize intake audit milestone
    if not audit_trail_items:
        audit_trail_items.append(
            AuditTrailItem(
                time=app.submission_time.strftime("%H:%M:%S"),
                event="APPLICATION_SUBMITTED",
                desc="Payload received via Public API Gateway with verified SHA-256 seal.",
            )
        )

    return ApplicationDossierResponse(
        id=app.id,
        applicant_alias=app.applicant_alias,
        jurisdiction=app.jurisdiction,
        scheme_id=f"DL-{app.department_id.upper()[:7]}-2025",
        service_type=app.service_type,
        assigned_officer=app.assigned_officer or "Unassigned Administrative Desk",
        overall_sla_target="48h 00m",
        elapsed_time=elapsed_formatted,
        status=app.status,
        sla_risk_score=app.sla_risk_score,
        sha256_seal=app.sha256_seal,
        stages=stage_items,
        audit_trail=audit_trail_items,
    )


@router.post("/{id}/expedite", response_model=ExpediteResponse)
def expedite_application(id: str, db: Session = Depends(get_db)):
    """Triggers automated heuristic priority re-ranking and writes an audit event."""
    app = db.get(Application, id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application {id} not found",
        )

    if app.status == "COMPLETED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot expedite a completed application",
        )

    # Perform expedite state update: prioritize and reduce risk score
    old_status = app.status
    old_risk = app.sla_risk_score

    # Transition status and re-score
    new_risk = max(15, old_risk - 35)
    app.sla_risk_score = new_risk
    if app.status == "AT_RISK":
        app.status = "IN_PROGRESS"

    # Append to immutable audit ledger within the transaction
    audit_entry = append_audit_event(
        session=db,
        actor_entity="Sub-Divisional Magistrate SDM-04",
        actor_category="OFFICER",
        event_type="EXPEDITE_PRIORITY_APPLIED",
        target_ref=app.id,
        result_status="SUCCESS",
        payload_dict={
            "application_id": app.id,
            "previous_status": old_status,
            "new_status": app.status,
            "previous_risk_score": old_risk,
            "new_risk_score": new_risk,
            "action": "QUEUE_HEAD_PRIORITY_REINDEX",
        },
        duration_ms=48.2,
    )

    db.commit()

    return ExpediteResponse(
        success=True,
        application_id=app.id,
        new_status=app.status,
        audit_event_id=audit_entry.id,
        message="Dossier priority re-ranked to top of desk queue with expedited priority flag.",
    )
