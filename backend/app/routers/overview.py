"""Overview & Civic Metrics Router (Section 4.1)."""

from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.application import Application
from app.models.department import Department
from app.schemas.overview import DepartmentWorkloadItem, OverviewStatsResponse

router = APIRouter(prefix="/overview", tags=["Overview"])


@router.get("/stats", response_model=OverviewStatsResponse)
def get_overview_stats(db: Session = Depends(get_db)):
    """Returns platform-wide aggregate performance metrics and queue telemetry."""
    total_apps = db.query(func.count(Application.id)).scalar() or 0
    pending_pipeline = (
        db.query(func.count(Application.id))
        .filter(Application.status.in_(["IN_PROGRESS", "AT_RISK"]))
        .scalar()
        or 0
    )
    at_risk = (
        db.query(func.count(Application.id))
        .filter(Application.status == "AT_RISK")
        .scalar()
        or 0
    )
    breached = (
        db.query(func.count(Application.id))
        .filter(Application.status == "BREACHED")
        .scalar()
        or 0
    )

    total_capacity = db.query(func.sum(Department.capacity_limit)).scalar() or 5131
    pending_cap_pct = (
        round((pending_pipeline / total_capacity) * 100.0, 1) if total_capacity else 0.0
    )

    if total_apps > 0:
        adherence = round((1.0 - (breached / total_apps)) * 100.0, 1)
    else:
        adherence = 100.0

    return OverviewStatsResponse(
        total_applications=total_apps,
        total_growth_pct="+8.4%",
        pending_pipeline=pending_pipeline,
        pending_capacity_pct=pending_cap_pct,
        applications_at_risk=at_risk,
        applications_breached=breached,
        sla_adherence_rate=adherence,
        target_adherence_rate=98.5,
        active_host="16 Cores (Apple M4 Localhost) [Simulated Telemetry Profile]",
        worker_threads_active=32,
        node_status="CONVERGED (0 lag)",
    )


@router.get("/department-workload", response_model=List[DepartmentWorkloadItem])
def get_department_workload(db: Session = Depends(get_db)):
    """Returns active workload capacity and slowest bottleneck stage per department."""
    depts = db.query(Department).order_by(Department.id.asc()).all()

    # Pre-aggregate active dossiers per department
    active_counts_query = (
        db.query(Application.department_id, func.count(Application.id))
        .filter(Application.status.in_(["IN_PROGRESS", "AT_RISK", "BREACHED"]))
        .group_by(Application.department_id)
        .all()
    )
    active_map = {dept_id: count for dept_id, count in active_counts_query}

    workload_items = []
    for dept in depts:
        active = active_map.get(dept.id, 0)
        utilization = (
            min(150, int(round((active / dept.capacity_limit) * 100.0)))
            if dept.capacity_limit > 0
            else 0
        )

        status = "critical" if utilization >= 85 else ("warning" if utilization >= 70 else "nominal")

        workload_items.append(
            DepartmentWorkloadItem(
                department_id=dept.id,
                name=dept.name,
                active_dossiers=active,
                capacity_limit=dept.capacity_limit,
                utilization_pct=utilization,
                status=status,
                slowest_stage=dept.slowest_stage,
            )
        )

    return workload_items
