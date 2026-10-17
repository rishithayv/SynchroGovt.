"""Pydantic schemas for Overview & Telemetry stats."""

from typing import List
from pydantic import BaseModel, ConfigDict, Field


class OverviewStatsResponse(BaseModel):
    """Aggregate statistics for executive administration view."""

    model_config = ConfigDict(extra="forbid")

    total_applications: int = Field(..., description="Total applications across all departments")
    total_growth_pct: str = Field(..., description="30-day percentage intake growth")
    pending_pipeline: int = Field(..., description="Count of applications actively in workflow")
    pending_capacity_pct: float = Field(..., description="Overall platform capacity utilization percentage")
    applications_at_risk: int = Field(..., description="Applications with SLA risk score 65-84")
    applications_breached: int = Field(..., description="Applications with SLA risk score 85+ or deadline exceeded")
    sla_adherence_rate: float = Field(..., description="Current adherence percentage")
    target_adherence_rate: float = Field(..., description="Statutory adherence target (98.5%)")
    active_host: str = Field(..., description="Host hardware description (Simulated Local Profile)")
    worker_threads_active: int = Field(..., description="Active processing worker threads")
    node_status: str = Field(..., description="Operational node state")


class DepartmentWorkloadItem(BaseModel):
    """Workload and capacity item per civic department."""

    model_config = ConfigDict(from_attributes=True)

    department_id: str
    name: str
    active_dossiers: int
    capacity_limit: int
    utilization_pct: int
    status: str
    slowest_stage: str
