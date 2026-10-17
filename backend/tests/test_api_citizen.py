"""HTTP integration tests for /api/v1/citizen endpoints."""

from fastapi.testclient import TestClient


def test_track_citizen_application_success(seeded_client: TestClient):
    """Verifies public tracking endpoint returns expected citizen-facing fields."""
    response = seeded_client.get("/api/v1/citizen/track/SG-2025-1001")
    assert response.status_code == 200
    data = response.json()

    assert data["reference_id"] == "SG-2025-1001"
    assert "service_title" in data
    assert "applicant_alias" in data
    assert "submission_date" in data
    assert "current_stage" in data
    assert 15 <= data["progress_percentage"] <= 100
    assert "verification_seal" in data
    assert data["verification_seal"]["hash_status"] == "SHA256:VALID"
    assert "QX-9982" in data["verification_seal"]["token_id"]


def test_track_citizen_application_not_found(seeded_client: TestClient):
    """Verifies 404 response on unknown reference ID."""
    response = seeded_client.get("/api/v1/citizen/track/SG-2099-UNKNOWN")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_simulate_citizen_submission_and_subsequent_track(seeded_client: TestClient):
    """Verifies submitting synthetic citizen intake and immediately tracking it."""
    payload = {
        "service_type": "Commercial Trade Licence Renewal",
        "applicant_alias": "Ananya Deshmukh (Fictional Demo Name)",
        "administrative_jurisdiction": "Central Delhi - Civil Lines Sub-Division",
        "mock_document_name": "demo_lease_agreement_synthetic.pdf",
        "is_synthetic_acknowledged": True,
    }

    # Submit
    submit_res = seeded_client.post("/api/v1/citizen/simulate-submission", json=payload)
    assert submit_res.status_code == 201
    submit_data = submit_res.json()

    assert submit_data["success"] is True
    ref_id = submit_data["generated_reference_id"]
    assert ref_id.startswith("SG-2025-")
    assert len(submit_data["intake_hash"]) == 64
    assert "zero pii" in submit_data["disclaimer"].lower()

    # Track immediately
    track_res = seeded_client.get(f"/api/v1/citizen/track/{ref_id}")
    assert track_res.status_code == 200
    track_data = track_res.json()

    assert track_data["reference_id"] == ref_id
    assert track_data["service_title"] == "Commercial Trade Licence Renewal"
    assert track_data["applicant_alias"] == "Ananya Deshmukh (Fictional Demo Name)"
    assert track_data["current_stage"] == "01. SUBMITTED"
    assert track_data["progress_percentage"] == 15


def test_simulate_submission_rejected_without_acknowledgment(seeded_client: TestClient):
    """Verifies rejection with 422 if synthetic demonstration is not acknowledged."""
    payload = {
        "service_type": "Commercial Trade Licence Renewal",
        "applicant_alias": "Demo Name",
        "administrative_jurisdiction": "Central Delhi",
        "is_synthetic_acknowledged": False,  # unacknowledged
    }
    response = seeded_client.post("/api/v1/citizen/simulate-submission", json=payload)
    assert response.status_code == 422
    assert "synthetic" in response.json()["detail"].lower()
