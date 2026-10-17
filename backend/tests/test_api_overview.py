"""HTTP integration tests for /api/v1/overview endpoints."""

from fastapi.testclient import TestClient


def test_get_overview_stats(seeded_client: TestClient):
    """Verifies GET /api/v1/overview/stats returns valid aggregate metrics."""
    response = seeded_client.get("/api/v1/overview/stats")
    assert response.status_code == 200
    data = response.json()

    assert data["total_applications"] >= 3142
    assert data["pending_pipeline"] > 0
    assert "pending_capacity_pct" in data
    assert "applications_at_risk" in data
    assert "applications_breached" in data
    assert 0.0 <= data["sla_adherence_rate"] <= 100.0
    assert "Simulated Telemetry Profile" in data["active_host"]
    assert data["node_status"] == "CONVERGED (0 lag)"


def test_get_department_workload(seeded_client: TestClient):
    """Verifies GET /api/v1/overview/department-workload returns all 4 civic departments."""
    response = seeded_client.get("/api/v1/overview/department-workload")
    assert response.status_code == 200
    departments = response.json()

    assert len(departments) == 4
    dept_ids = {d["department_id"] for d in departments}
    assert dept_ids == {"dept_revenue", "dept_municipal", "dept_transport", "dept_social"}

    for d in departments:
        assert d["capacity_limit"] > 0
        assert d["active_dossiers"] >= 0
        assert 0 <= d["utilization_pct"] <= 150
        assert d["status"] in {"nominal", "warning", "critical"}
        assert d["slowest_stage"].startswith("0")
