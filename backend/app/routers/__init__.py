"""SynchroGov Routers Package."""

from app.routers.overview import router as overview_router
from app.routers.applications import router as applications_router
from app.routers.citizen import router as citizen_router
from app.routers.sla import router as sla_router
from app.routers.health import router as health_router
from app.routers.audit import router as audit_router

__all__ = [
    "overview_router",
    "applications_router",
    "citizen_router",
    "sla_router",
    "health_router",
    "audit_router",
]
