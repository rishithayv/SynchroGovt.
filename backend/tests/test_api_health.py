"""HTTP integration tests for /api/v1/health endpoints."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.incident import IncidentTelemetry


def test_get_health_telemetry(seeded_client: TestClient):
    """Verifies telemetry response returns health status for services and recent incidents."""
    response = seeded_client.get("/api/v1/health/telemetry")
    assert response.status_code == 200
    data = response.json()

    assert data["node_id"] == "DEL-PROD-01"
    assert "Simulated Telemetry Profile" in data["hardware_profile"]
    assert data["environment_type"] == "SYNTHETIC_LOCAL_DEMO"
    assert data["overall_availability"] > 99.0

    # Services dictionary
    services = data["services"]
    assert "gateway" in services
    assert "database" in services
    assert "workers" in services
    assert "heuristics" in services

    assert services["gateway"]["status"] == "HEALTHY"
    assert services["database"]["status"] == "HEALTHY"

    # Incidents list
    assert len(data["recent_incidents"]) > 0
    for inc in data["recent_incidents"]:
        assert inc["incident_id"].startswith("INC-")
        assert inc["status"] in {"RESOLVED", "ACTIVE", "INSPECTING"}


def test_trigger_synthetic_fault(seeded_client: TestClient, db_session: Session):
    """Verifies triggering synthetic fault injects record into incident log and audit ledger."""
    response = seeded_client.post(
        "/api/v1/health/trigger-synthetic-fault",
        json={"fault_type": "SYNTHETIC_WORKER_DEADLOCK"},
    )
    assert response.status_code == 200
    data = response.json()

    assert data["success"] is True
    assert data["status"] == "INJECTED_FOR_DEMO"
    assert data["recovery_eta_seconds"] == 8.4
    inc_id = data["incident_id"]

    # Verify incident persisted in database
    incident = db_session.get(IncidentTelemetry, inc_id)
    assert incident is not None
    assert incident.severity == "HIGH"
    assert incident.mttr_seconds == 8.4
