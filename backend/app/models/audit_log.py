"""SQLAlchemy model for Audit Ledger.

Implements Section 3.3 of the SynchroGov Handoff Specification.
"""

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, Float, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class AuditLedger(Base):
    """Immutable audit trail for all governance events (Section 3.3)."""

    __tablename__ = "audit_ledger"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, comment="e.g. EVT-90412"
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    actor_entity: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="e.g. Watchdog Orchestrator, Citizen"
    )
    actor_category: Mapped[str] = mapped_column(
        String(50), nullable=False, comment="SERVICE, OFFICER, CITIZEN"
    )
    event_type: Mapped[str] = mapped_column(
        String(100), nullable=False, comment="AUTO_RECOVERY_TRIGGERED, STAGE_TRANSITION, etc."
    )
    target_ref: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="e.g. SG-2025-8914 or Worker-03"
    )
    result_status: Mapped[str] = mapped_column(
        String(50), nullable=False, comment="SUCCESS, TRIGGERED, WARNING"
    )
    execution_node: Mapped[str] = mapped_column(
        String(100), default="DEL-PROD-01", nullable=False
    )
    duration_ms: Mapped[Optional[float]] = mapped_column(
        Float, nullable=True
    )
    cryptographic_hash: Mapped[str] = mapped_column(
        String(64), nullable=False, comment="SHA-256 integrity seal"
    )
    payload_json: Mapped[str] = mapped_column(
        Text, nullable=False, comment="JSON string representation of event context"
    )

    def __repr__(self) -> str:
        return f"<AuditLedger(id={self.id}, type={self.event_type}, actor={self.actor_entity}, status={self.result_status})>"


# Index on timestamp descending for timeline lookups
Index("idx_audit_timestamp", AuditLedger.timestamp.desc())
