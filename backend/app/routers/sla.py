"""SLA Intelligence & Bottleneck Analytics Router (Section 4.4)."""

from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.application import Application, StageHistory
from app.schemas.sla import (
    ExplainableDossierFactor,
    ExplainableDossierItem,
    PipelineDwellLatencyItem,
    SlaIntelligenceResponse,
)
from app.services.deterministic_sla import calculate_sla_risk

router = APIRouter(prefix="/sla", tags=["SLA Intelligence"])

STAGE_CAPS = {
    "01. SUBMITTED": 2.0,
    "02. DOCUMENT_VALIDATION": 8.0,
    "03. REVENUE_VERIFICATION": 24.0,
    "04. APPROVAL": 12.0,
    "05. CERTIFICATE_GENERATION": 2.0,
    "06. COMPLETED": 0.5,
}

DISPLAY_NAMES = {
    "01. SUBMITTED": "01. INGESTION",
    "02. DOCUMENT_VALIDATION": "02. DOC_VALID",
    "03. REVENUE_VERIFICATION": "03. REV_VERIFY",
    "04. APPROVAL": "04. APPROVAL",
    "05. CERTIFICATE_GENERATION": "05. CERT_GEN",
    "06. COMPLETED": "06. COMPLETED",
}


@router.get("/intelligence", response_model=SlaIntelligenceResponse)
def get_sla_intelligence(db: Session = Depends(get_db)):
    """Computes statutory stage dwell chokepoints and top explainable SLA risk dossiers."""
    # 1. Pipeline Dwell Latency computation from stage history
    dwell_aggregates = (
        db.query(
            StageHistory.stage_name,
            func.avg(StageHistory.dwell_time_seconds).label("avg_sec"),
        )
        .filter(StageHistory.dwell_time_seconds.isnot(None))
        .group_by(StageHistory.stage_name)
        .all()
    )

    avg_dwell_map = {
        row[0]: (row[1] / 3600.0 if row[1] else 0.0) for row in dwell_aggregates
    }

    pipeline_dwell: List[PipelineDwellLatencyItem] = []
    for stage_key, cap_h in STAGE_CAPS.items():
        actual_h = round(avg_dwell_map.get(stage_key, 0.4), 1)
        if actual_h > cap_h:
            status = "CRITICAL_CHOKEPOINT" if (actual_h / cap_h) >= 1.2 else "SLIGHT_LAG"
        elif actual_h >= cap_h * 0.8:
            status = "ON_TRACK"
        else:
            status = "NOMINAL"

        pipeline_dwell.append(
            PipelineDwellLatencyItem(
                stage=DISPLAY_NAMES.get(stage_key, stage_key),
                actual_hours=actual_h,
                cap_hours=cap_h,
                status=status,
            )
        )

    # 2. Top At-Risk Dossiers with Dynamic Explainable Factor Calculations
    top_at_risk_apps = (
        db.query(Application)
        .filter(Application.status.in_(["AT_RISK", "BREACHED"]))
        .order_by(Application.sla_risk_score.desc(), Application.submission_time.asc())
        .limit(6)
        .all()
    )

    explainable_dossiers: List[ExplainableDossierItem] = []
    for app in top_at_risk_apps:
        # Re-evaluate factors deterministically through the SLA engine
        stage_cap = STAGE_CAPS.get(app.current_stage, 24.0)
        dwell_est = (
            app.stage_history[-1].dwell_time_seconds / 3600.0
            if app.stage_history and app.stage_history[-1].dwell_time_seconds
            else stage_cap * 1.4
        )

        assessment = calculate_sla_risk(
            stage_dwell_time=dwell_est,
            sla_limit=stage_cap,
            queue_depth=85.0,
            average_capacity=60.0,
            citizen_wait_delta=0.45,
            dossier_id=app.id,
            service_name=app.service_type,
        )

        overdue_margin = (
            f"+{dwell_est - stage_cap:.1f}h BEYOND SLA"
            if dwell_est > stage_cap
            else "APPROACHING DEADLINE"
        )

        factors_list = [
            ExplainableDossierFactor(factor=f.factor, penalty=f.penalty)
            for f in assessment.factors
        ]

        explainable_dossiers.append(
            ExplainableDossierItem(
                dossier_id=app.id,
                risk_score=app.sla_risk_score,
                severity=app.status,
                overdue_margin=overdue_margin,
                service_name=app.service_type,
                factors=factors_list,
                recommended_action=assessment.recommended_action,
                action_type=assessment.action_type,
            )
        )

    return SlaIntelligenceResponse(
        model_info={
            "type": "SIMULATED_RULE_BASED_RISK_ENGINE",
            "spec": "Statutory-Heuristic-v2",
            "fastapi_scikit_ready": True,
        },
        pipeline_dwell_latency=pipeline_dwell,
        explainable_dossiers=explainable_dossiers,
    )
