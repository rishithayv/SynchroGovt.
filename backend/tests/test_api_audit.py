"""HTTP integration tests for /api/v1/audit endpoints."""

from fastapi.testclient import TestClient


def test_get_audit_logs_default_pagination(seeded_client: TestClient):
    """Verifies default pagination of audit logs returns 10 items and valid chain state."""
    response = seeded_client.get("/api/v1/audit/logs")
    assert response.status_code == 200
    data = response.json()

    assert data["total_records"] >= 1420
    assert data["page"] == 1
    assert data["limit"] == 10
    assert len(data["items"]) == 10
    assert data["is_chain_valid"] is True
    assert data["consensus_engine"] == "M4_LOCAL_DETERMINISTIC"


def test_get_audit_logs_category_filter(seeded_client: TestClient):
    """Verifies filtering audit ledger entries by actor category."""
    response = seeded_client.get("/api/v1/audit/logs?actor_category=SERVICE")
    assert response.status_code == 200
    data = response.json()

    for item in data["items"]:
        assert item["actor_category"] == "SERVICE"


def test_get_audit_logs_event_type_filter(seeded_client: TestClient):
    """Verifies filtering audit ledger entries by event type."""
    response = seeded_client.get("/api/v1/audit/logs?event_type=AUTO_RECOVERY_TRIGGERED")
    assert response.status_code == 200
    data = response.json()

    for item in data["items"]:
        assert item["event_type"] == "AUTO_RECOVERY_TRIGGERED"


def test_get_audit_logs_search(seeded_client: TestClient):
    """Verifies searching across audit ledger payloads and references."""
    response = seeded_client.get("/api/v1/audit/logs?search=DEL-PROD-01")
    assert response.status_code == 200
    data = response.json()

    assert len(data["items"]) > 0
    for item in data["items"]:
        assert (
            "DEL-PROD-01" in item["id"]
            or "DEL-PROD-01" in item["actor_entity"]
            or "DEL-PROD-01" in str(item["payload"])
        )


def test_get_audit_logs_status_filter(seeded_client: TestClient):
    """Verifies filtering audit ledger entries by result status."""
    response = seeded_client.get("/api/v1/audit/logs?status=SUCCESS")
    assert response.status_code == 200
    data = response.json()

    assert len(data["items"]) > 0
    for item in data["items"]:
        assert item["status"] == "SUCCESS"


def test_get_audit_logs_summary_stats(seeded_client: TestClient):
    """Verifies that audit log response includes genuine summary counts from the database."""
    response = seeded_client.get("/api/v1/audit/logs")
    assert response.status_code == 200
    data = response.json()

    assert "summary" in data
    summary = data["summary"]
    assert summary is not None
    assert summary["total_events"] >= 1420
    assert summary["category_counts"]["SERVICE"] > 0
    assert summary["category_counts"]["OFFICER"] > 0
    assert summary["category_counts"]["CITIZEN"] > 0
    assert summary["status_counts"]["SUCCESS"] > 0
    assert summary["unique_actors"] >= 5


def test_audit_verification_intact_chain(seeded_client: TestClient):
    """Verifies that GET /api/v1/audit/verify confirms an intact SHA-256 chain across all records."""
    response = seeded_client.get("/api/v1/audit/verify")
    assert response.status_code == 200
    data = response.json()

    assert data["is_intact"] is True
    assert data["status"] == "VERIFIED_INTACT"
    assert data["total_records"] >= 1420
    assert data["verified_records"] == data["total_records"]
    assert data["genesis_hash"] == "0000000000000000000000000000000000000000000000000000000000000000"
    assert len(data["latest_hash"]) == 64
    assert data["compromised_record_id"] is None
    assert data["compromised_index"] is None
    assert "Successfully verified unbroken SHA-256 hash chain" in data["reason"]
    assert "T" in data["verified_at"]


def test_audit_verification_modified_payload(seeded_client: TestClient, db_session):
    """Verifies that modifying a record payload triggers TAMPER_DETECTED with the exact record ID."""
    from app.models.audit_log import AuditLedger

    # Tamper with an intermediate record
    target_entry = db_session.query(AuditLedger).filter(AuditLedger.id == "EVT-10020").first()
    assert target_entry is not None
    orig_payload = target_entry.payload_json
    target_entry.payload_json = orig_payload.replace("DEL-PROD-01", "TAMPERED_ROGUE_NODE")
    db_session.flush()

    try:
        response = seeded_client.get("/api/v1/audit/verify")
        assert response.status_code == 200
        data = response.json()

        assert data["is_intact"] is False
        assert data["status"] == "TAMPER_DETECTED"
        assert data["compromised_record_id"] == "EVT-10020"
        assert data["compromised_index"] == 19
        assert "Tamper detected at record index 19 (ID: EVT-10020)" in data["reason"]
    finally:
        # Restore original payload
        target_entry.payload_json = orig_payload
        db_session.flush()


def test_audit_verification_broken_previous_hash_link(seeded_client: TestClient, db_session):
    """Verifies that altering a stored SHA-256 seal triggers TAMPER_DETECTED."""
    from app.models.audit_log import AuditLedger

    target_entry = db_session.query(AuditLedger).filter(AuditLedger.id == "EVT-10045").first()
    assert target_entry is not None
    orig_hash = target_entry.cryptographic_hash
    target_entry.cryptographic_hash = "f" * 64
    db_session.flush()

    try:
        response = seeded_client.get("/api/v1/audit/verify")
        assert response.status_code == 200
        data = response.json()

        assert data["is_intact"] is False
        assert data["status"] == "TAMPER_DETECTED"
        assert data["compromised_record_id"] == "EVT-10045"
        assert data["compromised_index"] == 44
        assert "EVT-10045" in data["reason"]
    finally:
        target_entry.cryptographic_hash = orig_hash
        db_session.flush()


def test_audit_verification_malformed_record(seeded_client: TestClient, db_session):
    """Verifies that a record with a malformed/truncated hash is caught safely."""
    from app.models.audit_log import AuditLedger

    target_entry = db_session.query(AuditLedger).filter(AuditLedger.id == "EVT-10015").first()
    assert target_entry is not None
    orig_hash = target_entry.cryptographic_hash
    target_entry.cryptographic_hash = "CORRUPTED_SHORT_HASH"
    db_session.flush()

    try:
        response = seeded_client.get("/api/v1/audit/verify")
        assert response.status_code == 200
        data = response.json()

        assert data["is_intact"] is False
        assert data["status"] == "TAMPER_DETECTED"
        assert data["compromised_record_id"] == "EVT-10015"
        assert "Malformed or missing cryptographic hash seal" in data["reason"]
    finally:
        target_entry.cryptographic_hash = orig_hash
        db_session.flush()


def test_audit_verification_empty_ledger(client: TestClient, db_session):
    """Verifies that an empty audit ledger returns is_intact=True without error."""
    from app.models.audit_log import AuditLedger

    db_session.query(AuditLedger).delete()
    db_session.flush()

    response = client.get("/api/v1/audit/verify")
    assert response.status_code == 200
    data = response.json()

    assert data["is_intact"] is True
    assert data["status"] == "VERIFIED_INTACT"
    assert data["total_records"] == 0
    assert data["verified_records"] == 0
    assert data["latest_hash"] is None
    assert "genesis state intact" in data["reason"]

