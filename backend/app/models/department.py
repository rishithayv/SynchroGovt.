"""SQLAlchemy model for Department Workload and Capacity.

Supports Section 4.1 department workload queries.
"""

from typing import Optional

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Department(Base):
    """Civic department entity with statutory workload capacity limits."""

    __tablename__ = "departments"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, comment="e.g. dept_revenue"
    )
    name: Mapped[str] = mapped_column(
        String(255), nullable=False, comment="e.g. Revenue & Land Records"
    )
    capacity_limit: Mapped[int] = mapped_column(
        Integer, nullable=False, default=1500
    )
    slowest_stage: Mapped[str] = mapped_column(
        String(100), nullable=False, default="03. REV_VERIF"
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, default="nominal", comment="nominal, warning, critical"
    )

    def __repr__(self) -> str:
        return f"<Department(id={self.id}, name={self.name}, status={self.status})>"
