"""Pydantic schemas for SLA Intelligence and Bottleneck Analytics."""

from typing import Any, Dict, List
from pydantic import BaseModel, ConfigDict


class PipelineDwellLatencyItem(BaseModel):
    """Average dwell duration and benchmark cap per statutory stage."""

    stage: str
    actual_hours: float
    cap_hours: float
    status: str


class ExplainableDossierFactor(BaseModel):
    """Factor contribution to SLA risk score."""

    factor: str
    penalty: float


class ExplainableDossierItem(BaseModel):
    """Explainable risk profile for an active at-risk dossier."""

    dossier_id: str
    risk_score: int
    severity: str
    overdue_margin: str
    service_name: str
    factors: List[ExplainableDossierFactor]
    recommended_action: str
    action_type: str


class SlaIntelligenceResponse(BaseModel):
    """SLA Intelligence output including dwell pipeline and top explainable dossiers."""

    model_info: Dict[str, Any]
    pipeline_dwell_latency: List[PipelineDwellLatencyItem]
    explainable_dossiers: List[ExplainableDossierItem]
