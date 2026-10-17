"""SQLAlchemy model for Incidents and Health Telemetry.

Implements Section 3.4 of the SynchroGov Handoff Specification.
"""

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, Float, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class IncidentTelemetry(Base):
    """Operational anomaly and automated self-healing incident record (Section 3.4)."""

    __tablename__ = "incidents_telemetry"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, comment="e.g. INC-4092"
    )
    severity: Mapped[str] = mapped_column(
        String(50), nullable=False, comment="CRITICAL, HIGH, MEDIUM, LOW"
    )
    detected_anomaly: Mapped[str] = mapped_column(
        Text, nullable=False, comment="Description of anomaly pattern detected"
    )
    operational_impact: Mapped[str] = mapped_column(
        Text, nullable=False, comment="Impact on active queues, SLAs, or services"
    )
    automated_remedy: Mapped[str] = mapped_column(
        Text, nullable=False, comment="Action taken by self-healing orchestrator"
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, default="RESOLVED", comment="RESOLVED, ACTIVE, INSPECTING"
    )
    mttr_seconds: Mapped[Optional[float]] = mapped_column(
        Float, nullable=True, comment="Mean Time to Resolve in seconds"
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    def __repr__(self) -> str:
        return f"<IncidentTelemetry(id={self.id}, severity={self.severity}, status={self.status})>"


Index("idx_incident_timestamp", IncidentTelemetry.timestamp.desc())
Index("idx_incident_status", IncidentTelemetry.status)
