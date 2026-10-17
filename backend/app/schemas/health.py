"""Pydantic schemas for System Health, Self-Healing, and Fault Injection."""

from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ServiceTelemetryItem(BaseModel):
    """Runtime telemetry for an individual micro-subsystem."""

    name: str
    status: str
    p95_latency_ms: Optional[float] = None
    read_latency_ms: Optional[float] = None
    error_rate: Optional[float] = None
    active_pods: Optional[int] = None
    recovering: Optional[int] = None
    deadlocks: Optional[int] = None
    evals_per_sec: Optional[int] = None
    accuracy_audit: Optional[int] = None


class IncidentTelemetryItem(BaseModel):
    """Operational incident details with self-healing resolution."""

    incident_id: str
    severity: str
    detected_anomaly: str
    remedy: str
    mttr: str
    status: str
    timestamp: str


class HealthTelemetryResponse(BaseModel):
    """Local runtime node telemetry."""

    node_id: str
    hardware_profile: str
    environment_type: str
    overall_availability: float
    sla_target: float
    active_host_threads: int
    container_overhead_rss_mb: int
    thermals: str
    services: Dict[str, ServiceTelemetryItem]
    recent_incidents: List[IncidentTelemetryItem]


class TriggerFaultRequest(BaseModel):
    """Optional payload when invoking synthetic fault injection."""

    fault_type: Optional[str] = Field(
        "WORKER_THREAD_DEADLOCK",
        description="Type of synthetic fault (WORKER_THREAD_DEADLOCK, WAL_SYNC_JITTER, HEURISTIC_LATENCY_SPIKE)",
    )


class TriggerFaultResponse(BaseModel):
    """Result of synthetic fault injection into isolated demo test harness."""

    success: bool
    fault_type: str
    status: str
    affected_service: str
    incident_id: str
    recovery_eta_seconds: float
    message: str
