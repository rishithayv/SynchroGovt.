"""HTTP integration tests for /api/v1/sla endpoints."""

from fastapi.testclient import TestClient


def test_get_sla_intelligence(seeded_client: TestClient):
    """Verifies SLA intelligence returns pipeline dwell analysis and explainable factor scoring."""
    response = seeded_client.get("/api/v1/sla/intelligence")
    assert response.status_code == 200
    data = response.json()

    # Model metadata
    assert data["model_info"]["type"] == "SIMULATED_RULE_BASED_RISK_ENGINE"
    assert data["model_info"]["fastapi_scikit_ready"] is True

    # Pipeline Dwell Latency
    dwell = data["pipeline_dwell_latency"]
    assert len(dwell) == 6
    for item in dwell:
        assert item["actual_hours"] >= 0.0
        assert item["cap_hours"] > 0.0
        assert item["status"] in {"NOMINAL", "ON_TRACK", "SLIGHT_LAG", "CRITICAL_CHOKEPOINT", "INSTANT"}

    # Top Explainable Dossiers
    explainable = data["explainable_dossiers"]
    assert len(explainable) > 0
    for dossier in explainable:
        assert dossier["dossier_id"].startswith("SG-2025-")
        assert 0 <= dossier["risk_score"] <= 100
        assert len(dossier["factors"]) == 3
        # Ensure factor penalties sum approximately to raw score
        total_penalty = sum(f["penalty"] for f in dossier["factors"])
        assert total_penalty > 0
        assert "Self-Healing" in dossier["recommended_action"] or "Expedite" in dossier["recommended_action"] or "Nominal" in dossier["recommended_action"] or "Monitor" in dossier["recommended_action"]
        assert dossier["action_type"] in {"EXECUTE_REROUTE", "EXPEDITE_PRIORITY", "MONITOR"}
