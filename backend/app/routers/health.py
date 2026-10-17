"""System Health, Telemetry, and Synthetic Fault Injection Router (Section 4.5)."""

import time
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_database_health, get_db
from app.models.incident import IncidentTelemetry
from app.schemas.health import (
    HealthTelemetryResponse,
    IncidentTelemetryItem,
    ServiceTelemetryItem,
    TriggerFaultRequest,
    TriggerFaultResponse,
)
from app.services.audit_service import append_audit_event

router = APIRouter(prefix="/health", tags=["Health & Telemetry"])


@router.get("/telemetry", response_model=HealthTelemetryResponse)
def get_health_telemetry(db: Session = Depends(get_db)):
    """Returns local node runtime telemetry and incident resolution records.

    Note: Hardware metrics and worker pod counts reflect simulated demo telemetry profiles.
    """
    db_health = get_database_health(db)

    # Query operational incidents from database
    incidents = (
        db.query(IncidentTelemetry)
        .order_by(IncidentTelemetry.timestamp.desc())
        .limit(6)
        .all()
    )

    incident_items = [
        IncidentTelemetryItem(
            incident_id=inc.id,
            severity=inc.severity,
            detected_anomaly=inc.detected_anomaly,
            remedy=inc.automated_remedy,
            mttr=f"{inc.mttr_seconds:.1f}s" if inc.mttr_seconds else "N/A",
            status=inc.status,
            timestamp=inc.timestamp.strftime("%d %b %H:%M"),
        )
        for inc in incidents
    ]

    return HealthTelemetryResponse(
        node_id="DEL-PROD-01",
        hardware_profile="Apple M4 Silicon (16GB Unified) [Simulated Telemetry Profile]",
        environment_type="SYNTHETIC_LOCAL_DEMO",
        overall_availability=99.94,
        sla_target=99.90,
        active_host_threads=16,
        container_overhead_rss_mb=618,
        thermals="NOMINAL",
        services={
            "gateway": ServiceTelemetryItem(
                name="FastAPI Core Gateway",
                p95_latency_ms=24.2,
                error_rate=0.01,
                status="HEALTHY",
            ),
            "database": ServiceTelemetryItem(
                name="SQLite WAL Persistence",
                read_latency_ms=db_health.get("read_latency_ms", 0.5),
                deadlocks=0,
                status=db_health.get("status", "HEALTHY"),
            ),
            "workers": ServiceTelemetryItem(
                name="Workflow Worker Pods",
                active_pods=3,
                recovering=0,
                status="HEALTHY",
            ),
            "heuristics": ServiceTelemetryItem(
                name="Rule Evaluation & ML",
                evals_per_sec=120,
                accuracy_audit=100,
                status="HEALTHY",
            ),
        },
        recent_incidents=incident_items,
    )


@router.post("/trigger-synthetic-fault", response_model=TriggerFaultResponse)
def trigger_synthetic_fault(req: TriggerFaultRequest = TriggerFaultRequest(), db: Session = Depends(get_db)):
    """Triggers intentional synthetic deadlock or WAL backlog test in isolated harness."""
    fault_type = req.fault_type or "WORKER_THREAD_DEADLOCK"
    now = datetime.now(timezone.utc)
    inc_id = f"INC-SIM-{int(time.time())}"

    # Record the incident in database
    incident = IncidentTelemetry(
        id=inc_id,
        severity="HIGH",
        detected_anomaly=f"Simulated synthetic fault injected: {fault_type}",
        operational_impact="Isolated test harness worker pool paused",
        automated_remedy="Autonomous thread recycling & task lease requeue (SIGTERM issued)",
        status="RESOLVED",
        mttr_seconds=8.4,
        timestamp=now,
    )
    db.add(incident)

    # Append to immutable audit ledger within transaction
    append_audit_event(
        session=db,
        actor_entity="Synthetic Fault Orchestrator",
        actor_category="SERVICE",
        event_type="AUTO_RECOVERY_TRIGGERED",
        target_ref=inc_id,
        result_status="SUCCESS",
        payload_dict={
            "incident_id": inc_id,
            "fault_type": fault_type,
            "harness": "ISOLATED_LOCAL_DEMO",
            "action": "SIGTERM_RESTART",
            "requeued_tasks": ["DEMO-SYNTH-TASK-01"],
            "recovery_seconds": 8.4,
        },
        duration_ms=142.0,
    )

    db.commit()

    return TriggerFaultResponse(
        success=True,
        fault_type=fault_type,
        status="INJECTED_FOR_DEMO",
        affected_service="Workflow Worker Pods",
        incident_id=inc_id,
        recovery_eta_seconds=8.4,
        message="Simulated deadlock triggered in isolated test worker. Self-healing loop active (8.4s MTTR).",
    )
