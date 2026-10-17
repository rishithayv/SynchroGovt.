"""Pydantic schemas for Governance & Immutable Audit Ledger."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class AuditLogItem(BaseModel):
    """Immutable audit record entry."""

    id: str
    timestamp: str
    actor_entity: str
    actor_category: str
    event_type: str
    target_node: str
    status: str
    sha256: str
    payload: Dict[str, Any]
    execution_node: Optional[str] = "DEL-PROD-01"
    duration_ms: Optional[float] = None


class AuditSummaryStats(BaseModel):
    """Aggregate counts for governance telemetry."""

    total_events: int
    category_counts: Dict[str, int]
    status_counts: Dict[str, int]
    unique_actors: int


class AuditLogListResponse(BaseModel):
    """Paginated list of immutable audit entries with cryptographic chain integrity status."""

    total_records: int
    ledger_chain_root: str
    consensus_engine: str
    is_chain_valid: bool
    page: int
    limit: int
    items: List[AuditLogItem]
    summary: Optional[AuditSummaryStats] = None


class AuditVerificationResponse(BaseModel):
    """Structured result of cryptographic SHA-256 ledger integrity verification."""

    is_intact: bool
    status: str  # "VERIFIED_INTACT" | "TAMPER_DETECTED" | "VERIFICATION_ERROR"
    total_records: int
    verified_records: int
    genesis_hash: str
    latest_hash: Optional[str] = None
    compromised_record_id: Optional[str] = None
    compromised_index: Optional[int] = None
    reason: str
    verified_at: str

