"""SynchroGov API Main Application Entry Point.

Mounts modular /api/v1 endpoints and preserves backward-compatible aliases.
"""

from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import API_V1_PREFIX
from app.core.database import engine, get_database_health, get_db
from app.models.application import Application, StageHistory
from app.models.base import Base
import app.models  # Ensure all model tables are registered in Base.metadata

from app.routers import (
    applications_router,
    audit_router,
    citizen_router,
    health_router,
    overview_router,
    sla_router,
)
from app.schemas.application import (
    ApplicationCreateLegacy,
    ApplicationResponseLegacy,
)
from app.services.audit_service import append_audit_event
from app.services.seed_synthetic import generate_application_seal


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event handler verifying database connectivity and creating tables."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="SynchroGov API",
    description="AI-powered Government Service Reliability Platform",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount modular REST API endpoints under /api/v1
app.include_router(overview_router, prefix=API_V1_PREFIX)
app.include_router(applications_router, prefix=API_V1_PREFIX)
app.include_router(citizen_router, prefix=API_V1_PREFIX)
app.include_router(sla_router, prefix=API_V1_PREFIX)
app.include_router(health_router, prefix=API_V1_PREFIX)
app.include_router(audit_router, prefix=API_V1_PREFIX)


# ==============================================================================
# Backward-Compatibility Root Aliases (Required by Phase 0 & Handoff Spec)
# ==============================================================================

@app.get("/health", tags=["Health"])
def root_health_check(db: Session = Depends(get_db)):
    """Root health check preserved for backward-compatibility with Day 1 probes."""
    db_status = get_database_health(db)
    return {
        "status": "healthy" if db_status["is_connected"] else "degraded",
        "service": "synchrogov-api",
        "version": "0.1.0",
        "database": db_status,
    }


@app.get("/health/database", tags=["Health"])
def root_health_database(db: Session = Depends(get_db)):
    """Database connectivity health check preserved for Day 1 test suite."""
    return get_database_health(db)


@app.post(
    "/applications",
    response_model=ApplicationResponseLegacy,
    status_code=status.HTTP_201_CREATED,
    tags=["Applications"],
)
def root_create_application(
    payload: ApplicationCreateLegacy,
    db: Session = Depends(get_db),
):
    """Legacy intake endpoint preserved for Day 1 backward-compatibility."""
    citizen_clean = payload.citizen_id.strip()
    if not citizen_clean:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Citizen ID cannot be empty",
        )

    now = datetime.now(timezone.utc)
    sla_deadline = now + timedelta(hours=24.0)

    # Generate sequential unique reference ID
    total_apps = db.query(func.count(Application.id)).scalar() or 0
    ref_id = f"SG-2025-{7001 + total_apps}"

    sha_seal = generate_application_seal(
        app_id=ref_id,
        applicant_alias=citizen_clean,
        service_type=payload.service_type,
        submission_time=now,
        sla_deadline=sla_deadline,
        jurisdiction="Central Delhi District, Civil Lines",
    )

    app_record = Application(
        id=ref_id,
        applicant_alias=citizen_clean,
        service_type=payload.service_type,
        department_id="dept_revenue",
        current_stage="01. SUBMITTED",
        status="IN_PROGRESS",
        submission_time=now,
        sla_deadline=sla_deadline,
        sla_risk_score=10,
        assigned_officer="Patwari Desk DEL-PW-8812",
        jurisdiction="Central Delhi District, Civil Lines",
        sha256_seal=sha_seal,
        created_at=now,
    )
    db.add(app_record)

    stage_record = StageHistory(
        application_id=ref_id,
        stage_name="01. SUBMITTED",
        entered_at=now,
        exited_at=None,
        dwell_time_seconds=0.0,
        status="CURRENT",
        notes="Legacy intake endpoint creation",
    )
    db.add(stage_record)

    append_audit_event(
        session=db,
        actor_entity="Legacy API Intake",
        actor_category="SERVICE",
        event_type="APPLICATION_CREATED",
        target_ref=ref_id,
        result_status="SUCCESS",
        payload_dict={
            "application_id": ref_id,
            "citizen_id": citizen_clean,
            "service_type": payload.service_type,
        },
    )

    db.commit()

    return ApplicationResponseLegacy(
        id=ref_id,
        application_number=ref_id,
        citizen_id=citizen_clean,
        service_type=payload.service_type,
        status="IN_PROGRESS",
        current_stage="01. SUBMITTED",
        submitted_at=now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        updated_at=now.strftime("%Y-%m-%dT%H:%M:%SZ"),
    )
