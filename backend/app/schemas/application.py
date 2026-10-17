"""Pydantic schemas for Application Management & Dossier views."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ApplicationListItem(BaseModel):
    """Summarized application record for administration tabular views."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    service_type: str
    applicant_alias: str
    department_id: str
    department_name: str
    current_stage: str
    submission_time: str
    sla_deadline: str
    time_remaining_formatted: str
    status: str
    sla_risk_score: int


class ApplicationListResponse(BaseModel):
    """Paginated list of applications."""

    total_records: int
    page: int
    limit: int
    items: List[ApplicationListItem]


class StageDossierItem(BaseModel):
    """Lifecycle stage status within an application dossier."""

    index: str
    name: str
    status: str
    timestamp: Optional[str] = None
    remaining: Optional[str] = None
    dwell_time_seconds: Optional[float] = None


class AuditTrailItem(BaseModel):
    """Audit milestone in dossier timeline."""

    time: str
    event: str
    desc: str


class ApplicationDossierResponse(BaseModel):
    """Comprehensive dossier details for application management."""

    id: str
    applicant_alias: str
    jurisdiction: str
    scheme_id: str
    service_type: str
    assigned_officer: Optional[str] = None
    overall_sla_target: str
    elapsed_time: str
    status: str
    sla_risk_score: int
    sha256_seal: str
    stages: List[StageDossierItem]
    audit_trail: List[AuditTrailItem]


class ExpediteResponse(BaseModel):
    """Result of an automated desk priority re-ranking action."""

    success: bool
    application_id: str
    new_status: str
    audit_event_id: str
    message: str


# Backward-compatible schemas for Day 1 POST /applications
class ApplicationCreateLegacy(BaseModel):
    """Legacy client payload for application creation."""

    model_config = ConfigDict(extra="ignore")

    citizen_id: str
    service_type: str = "INCOME_CERTIFICATE"


class ApplicationResponseLegacy(BaseModel):
    """Legacy application response envelope."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    application_number: str
    citizen_id: str
    service_type: str
    status: str
    current_stage: str
    submitted_at: str
    updated_at: str
