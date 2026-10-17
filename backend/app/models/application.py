"""SQLAlchemy models for Applications and Stage History.

Implements Section 3.1 & 3.2 of the SynchroGov Handoff Specification.
"""

from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import DateTime, Float, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Application(Base):
    """Statutory civic application entity (Section 3.1)."""

    __tablename__ = "applications"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, comment="e.g. SG-2025-8914"
    )
    applicant_alias: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="Synthetic non-PII citizen alias"
    )
    service_type: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="e.g. Issuance of Income Certificate"
    )
    department_id: Mapped[str] = mapped_column(
        String(64), nullable=False, index=True, comment="e.g. dept_revenue"
    )
    current_stage: Mapped[str] = mapped_column(
        String(100), nullable=False, comment="e.g. 03. REVENUE_VERIF"
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, index=True, comment="IN_PROGRESS, AT_RISK, BREACHED, COMPLETED"
    )
    submission_time: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    sla_deadline: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, index=True, comment="Statutory completion deadline"
    )
    sla_risk_score: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False, comment="0-100 deterministic risk score"
    )
    assigned_officer: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="e.g. Manoj Swarup (Patwari Ward 4B)"
    )
    jurisdiction: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="e.g. Central Delhi District, Civil Lines"
    )
    sha256_seal: Mapped[str] = mapped_column(
        String(64), nullable=False, comment="Cryptographic tamper-evident hash"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationship to stage history progression
    stage_history: Mapped[List["StageHistory"]] = relationship(
        "StageHistory",
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="StageHistory.id",
    )

    # Backward-compatibility accessors for early Day 1 prototypes
    @property
    def application_number(self) -> str:
        return self.id

    @property
    def citizen_id(self) -> str:
        return self.applicant_alias

    def __repr__(self) -> str:
        return f"<Application(id={self.id}, service={self.service_type}, status={self.status}, risk={self.sla_risk_score})>"


class StageHistory(Base):
    """Stage transition and dwell time audit history (Section 3.2)."""

    __tablename__ = "stage_history"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    application_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    stage_name: Mapped[str] = mapped_column(
        String(100), nullable=False, comment="e.g. 01. SUBMITTED"
    )
    entered_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    exited_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )
    dwell_time_seconds: Mapped[Optional[float]] = mapped_column(
        Float, nullable=True, comment="Total duration spent in this stage"
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, comment="COMPLETED, CURRENT, BLOCKED"
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    application: Mapped["Application"] = relationship(
        "Application",
        back_populates="stage_history",
    )

    def __repr__(self) -> str:
        return f"<StageHistory(app_id={self.application_id}, stage={self.stage_name}, status={self.status})>"


# Explicit indices matching handoff specification
Index("idx_app_status", Application.status)
Index("idx_app_department", Application.department_id)
Index("idx_app_sla", Application.sla_deadline)
