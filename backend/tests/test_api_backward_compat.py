"""HTTP integration tests for root backward-compatibility endpoints."""

from fastapi.testclient import TestClient


def test_root_health_check(client: TestClient):
    """Verifies GET /health root endpoint returns expected legacy health schema."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "healthy"
    assert data["service"] == "synchrogov-api"
    assert data["version"] == "0.1.0"
    assert "database" in data
    assert data["database"]["status"] == "HEALTHY"


def test_root_health_database(client: TestClient):
    """Verifies GET /health/database root endpoint returns active connection status."""
    response = client.get("/health/database")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "HEALTHY"
    assert data["is_connected"] is True
    assert data["foreign_keys_enabled"] is True


def test_root_post_applications_legacy(client: TestClient):
    """Verifies POST /applications legacy intake creates record and returns expected schema."""
    payload = {
        "citizen_id": "CIT-2026-LEGACY-001",
        "service_type": "INCOME_CERTIFICATE",
    }
    response = client.post("/applications", json=payload)
    assert response.status_code == 201
    data = response.json()

    assert data["citizen_id"] == "CIT-2026-LEGACY-001"
    assert data["service_type"] == "INCOME_CERTIFICATE"
    assert data["status"] == "IN_PROGRESS"
    assert data["current_stage"] == "01. SUBMITTED"
    assert "application_number" in data
    assert data["application_number"].startswith("SG-2025-")


def test_root_post_applications_empty_citizen_rejected(client: TestClient):
    """Verifies POST /applications rejects empty citizen_id with 422."""
    payload = {
        "citizen_id": "   ",
        "service_type": "INCOME_CERTIFICATE",
    }
    response = client.post("/applications", json=payload)
    assert response.status_code == 422
    assert "citizen id" in response.json()["detail"].lower()
