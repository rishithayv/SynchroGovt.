"""HTTP integration tests for /api/v1/applications endpoints."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.application import Application
from app.models.audit_log import AuditLedger


def test_list_applications_default_pagination(seeded_client: TestClient):
    """Verifies default pagination returns 10 applications with stable ordering."""
    response = seeded_client.get("/api/v1/applications")
    assert response.status_code == 200
    data = response.json()

    assert data["total_records"] >= 3142
    assert data["page"] == 1
    assert data["limit"] == 10
    assert len(data["items"]) == 10

    # Stable ordering: high risk scores appear at top
    scores = [item["sla_risk_score"] for item in data["items"]]
    assert scores == sorted(scores, reverse=True)


def test_list_applications_filters(seeded_client: TestClient):
    """Verifies filtering by status, department, and search."""
    # Status filter
    res_status = seeded_client.get("/api/v1/applications?status=AT_RISK")
    assert res_status.status_code == 200
    for item in res_status.json()["items"]:
        assert item["status"] == "AT_RISK"

    # Department filter
    res_dept = seeded_client.get("/api/v1/applications?department=dept_revenue")
    assert res_dept.status_code == 200
    for item in res_dept.json()["items"]:
        assert item["department_id"] == "dept_revenue"

    # Search filter
    res_search = seeded_client.get("/api/v1/applications?search=Income")
    assert res_search.status_code == 200
    for item in res_search.json()["items"]:
        assert "Income" in item["service_type"] or "Income" in item["applicant_alias"] or "Income" in item["id"]


def test_list_applications_pagination_bounds(seeded_client: TestClient):
    """Verifies boundary validations on page and limit query params."""
    # Page must be >= 1
    res_invalid_page = seeded_client.get("/api/v1/applications?page=0")
    assert res_invalid_page.status_code == 422

    # Limit must be <= 100
    res_invalid_limit = seeded_client.get("/api/v1/applications?limit=101")
    assert res_invalid_limit.status_code == 422


def test_get_application_dossier_success(seeded_client: TestClient):
    """Verifies retrieving dossier details for an existing application."""
    response = seeded_client.get("/api/v1/applications/SG-2025-1001/dossier")
    assert response.status_code == 200
    data = response.json()

    assert data["id"] == "SG-2025-1001"
    assert "applicant_alias" in data
    assert "jurisdiction" in data
    assert "service_type" in data
    assert len(data["stages"]) >= 1
    assert len(data["sha256_seal"]) == 64
    assert len(data["audit_trail"]) >= 1


def test_get_application_dossier_not_found(seeded_client: TestClient):
    """Verifies 404 response for non-existent application dossier."""
    response = seeded_client.get("/api/v1/applications/SG-NON-EXISTENT-9999/dossier")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_expedite_application_success(seeded_client: TestClient, db_session: Session):
    """Verifies successful expedite action reduces risk score and logs audit event."""
    # Find an AT_RISK application to expedite
    app = db_session.query(Application).filter(Application.status == "AT_RISK").first()
    assert app is not None
    original_risk = app.sla_risk_score

    response = seeded_client.post(f"/api/v1/applications/{app.id}/expedite")
    assert response.status_code == 200
    data = response.json()

    assert data["success"] is True
    assert data["application_id"] == app.id
    assert data["audit_event_id"].startswith("EVT-")

    # Verify database update
    db_session.refresh(app)
    assert app.sla_risk_score < original_risk

    # Verify audit record
    audit = db_session.get(AuditLedger, data["audit_event_id"])
    assert audit is not None
    assert audit.target_ref == app.id
    assert audit.event_type == "EXPEDITE_PRIORITY_APPLIED"


def test_expedite_completed_application_rejected(seeded_client: TestClient, db_session: Session):
    """Verifies attempting to expedite a completed application returns 400."""
    completed_app = db_session.query(Application).filter(Application.status == "COMPLETED").first()
    assert completed_app is not None

    response = seeded_client.post(f"/api/v1/applications/{completed_app.id}/expedite")
    assert response.status_code == 400
    assert "cannot expedite" in response.json()["detail"].lower()


def test_expedite_unknown_application_not_found(seeded_client: TestClient):
    """Verifies 404 on expediting an unknown application ID."""
    response = seeded_client.post("/api/v1/applications/SG-UNKNOWN-ID/expedite")
    assert response.status_code == 404
