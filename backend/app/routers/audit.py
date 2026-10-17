"""Governance & Audit Ledger Router (Section 4.6)."""

import json
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.audit_log import AuditLedger
from app.schemas.audit import (
    AuditLogItem,
    AuditLogListResponse,
    AuditSummaryStats,
    AuditVerificationResponse,
)
from app.services.audit_service import (
    get_audit_summary_stats,
    verify_audit_ledger_integrity,
)
from app.services.seed_synthetic import verify_audit_hash_chain

router = APIRouter(prefix="/audit", tags=["Audit Ledger"])


@router.get("/logs", response_model=AuditLogListResponse)
def get_audit_logs(
    actor_category: Optional[str] = Query(None, description="Filter by category (ALL, SERVICE, OFFICER, CITIZEN)"),
    event_type: Optional[str] = Query(None, description="Filter by event type"),
    status: Optional[str] = Query(None, description="Filter by result status (SUCCESS, TRIGGERED, WARNING)"),
    search: Optional[str] = Query(None, description="Search across ID, actor, or target reference"),
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
):
    """Returns paginated, filterable immutable audit ledger with cryptographic verification state and telemetry summaries."""
    query = db.query(AuditLedger)

    # Actor category filter
    if actor_category and actor_category.upper() != "ALL":
        query = query.filter(AuditLedger.actor_category == actor_category.upper())

    # Event type filter
    if event_type:
        query = query.filter(AuditLedger.event_type == event_type)

    # Status filter
    if status:
        query = query.filter(AuditLedger.result_status == status.upper())

    # Search filter
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                AuditLedger.id.ilike(search_term),
                AuditLedger.actor_entity.ilike(search_term),
                AuditLedger.target_ref.ilike(search_term),
                AuditLedger.payload_json.ilike(search_term),
            )
        )

    total_records = query.count()

    # Stable ordering: newest events first
    query = query.order_by(AuditLedger.timestamp.desc(), AuditLedger.id.desc())

    offset = (page - 1) * limit
    records = query.offset(offset).limit(limit).all()

    # Verify cryptographic hash chain integrity
    is_valid, msg, _ = verify_audit_hash_chain(db)

    # Compute genuine summary statistics across the complete ledger
    summary_dict = get_audit_summary_stats(db)
    summary_obj = AuditSummaryStats(**summary_dict)

    items = []
    for rec in records:
        try:
            payload = json.loads(rec.payload_json)
        except Exception:
            payload = {"raw": rec.payload_json}

        items.append(
            AuditLogItem(
                id=rec.id,
                timestamp=rec.timestamp.strftime("%Y-%m-%dT%H:%M:%SZ"),
                actor_entity=rec.actor_entity,
                actor_category=rec.actor_category,
                event_type=rec.event_type,
                target_node=rec.target_ref,
                status=rec.result_status,
                sha256=rec.cryptographic_hash,
                execution_node=rec.execution_node,
                duration_ms=rec.duration_ms,
                payload=payload,
            )
        )

    return AuditLogListResponse(
        total_records=total_records,
        ledger_chain_root="0000000000000000000000000000000000000000000000000000000000000000",
        consensus_engine="M4_LOCAL_DETERMINISTIC",
        is_chain_valid=is_valid,
        page=page,
        limit=limit,
        items=items,
        summary=summary_obj,
    )


@router.get("/verify", response_model=AuditVerificationResponse)
def verify_audit_chain(db: Session = Depends(get_db)):
    """Executes read-only cryptographic verification of the SHA-256 audit ledger hash chain.

    Recomputes hashes sequentially from genesis root. Distinguishes:
    - VERIFIED_INTACT: all hashes and chain links are strictly valid.
    - TAMPER_DETECTED: hash mismatch or missing/malformed hash seal.
    - VERIFICATION_ERROR: operational error during verification.
    """
    result = verify_audit_ledger_integrity(db)
    return AuditVerificationResponse(**result)

