"""Tests for the Deterministic SLA Risk Engine and Explainability Service."""

import time
import pytest

from app.services.deterministic_sla import (
    calculate_sla_risk,
    SlaRiskAssessment,
    RiskFactorBreakdown,
)


def test_sla_risk_nominal_case():
    """Tests normal operating conditions with low dwell and low queue."""
    res = calculate_sla_risk(
        stage_dwell_time=4.0,
        sla_limit=24.0,
        queue_depth=20.0,
        average_capacity=100.0,
        citizen_wait_delta=0.0,
        dossier_id="SG-TEST-001",
    )
    # (4/24 * 50) = 8.33; (20/100 * 30) = 6.0; (0 * 20) = 0.0 -> total 14.33 -> score 14
    assert res.risk_score == 14
    assert res.severity == "NOMINAL"
    assert res.action_type == "MONITOR"
    assert len(res.factors) == 3
    assert res.factors[0].name == "STAGE_DWELL"
    assert res.factors[1].name == "QUEUE_PRESSURE"
    assert res.factors[2].name == "CITIZEN_WAIT_DELTA"


def test_sla_risk_boundary_zero():
    """Tests lower boundary where all inputs are zero."""
    res = calculate_sla_risk(
        stage_dwell_time=0.0,
        sla_limit=24.0,
        queue_depth=0.0,
        average_capacity=100.0,
        citizen_wait_delta=0.0,
    )
    assert res.risk_score == 0
    assert res.raw_score == 0.0
    assert res.severity == "NOMINAL"


def test_sla_risk_boundary_clamped_at_100():
    """Tests upper boundary where extreme backlog and dwell are clamped to 100."""
    res = calculate_sla_risk(
        stage_dwell_time=72.0,  # 3x statutory cap (150 pts raw)
        sla_limit=24.0,
        queue_depth=500.0,      # 5x capacity (150 pts raw)
        average_capacity=100.0,
        citizen_wait_delta=2.0, # 200% wait delta (40 pts raw)
    )
    assert res.risk_score == 100
    assert res.raw_score == 340.0
    assert res.severity == "BREACHED"
    assert res.action_type == "EXECUTE_REROUTE"


def test_sla_risk_threshold_breakdowns():
    """Verifies severity tier classifications across score boundaries."""
    # Elevated (40 - 64)
    # (16/24 * 50 = 33.33) + (35/100 * 30 = 10.5) = 43.83 -> 44
    res_elevated = calculate_sla_risk(16.0, 24.0, 35.0, 100.0, 0.0)
    assert 40 <= res_elevated.risk_score < 65
    assert res_elevated.severity == "ELEVATED"

    # At Risk (65 - 84)
    # (24/24 * 50 = 50.0) + (55/100 * 30 = 16.5) = 66.5 -> 67
    res_at_risk = calculate_sla_risk(24.0, 24.0, 55.0, 100.0, 0.0)
    assert 65 <= res_at_risk.risk_score < 85
    assert res_at_risk.severity == "AT_RISK"
    assert res_at_risk.action_type == "EXPEDITE_PRIORITY"


def test_sla_risk_strict_determinism():
    """Verifies that 1,000 identical evaluations produce bit-for-bit identical results."""
    baseline = calculate_sla_risk(12.5, 24.0, 68.0, 150.0, 0.15, "SG-DET-1")
    for _ in range(1000):
        sample = calculate_sla_risk(12.5, 24.0, 68.0, 150.0, 0.15, "SG-DET-1")
        assert sample.risk_score == baseline.risk_score
        assert sample.raw_score == baseline.raw_score
        assert sample.severity == baseline.severity
        assert sample.recommended_action == baseline.recommended_action


def test_sla_risk_default_citizen_wait_delta():
    """Verifies citizen_wait_delta defaults to 0.0 when omitted or None."""
    res_none = calculate_sla_risk(10.0, 24.0, 50.0, 100.0, citizen_wait_delta=None)
    res_zero = calculate_sla_risk(10.0, 24.0, 50.0, 100.0, citizen_wait_delta=0.0)
    assert res_none.risk_score == res_zero.risk_score
    assert res_none.raw_score == res_zero.raw_score


def test_invalid_input_rejections():
    """Verifies that negative values, zero divisors, and wrong types raise explicit exceptions."""
    # Negative stage dwell time
    with pytest.raises(ValueError, match="stage_dwell_time cannot be negative"):
        calculate_sla_risk(-1.0, 24.0, 10.0, 100.0)

    # Zero SLA limit (division by zero guard)
    with pytest.raises(ValueError, match="sla_limit must be a strictly positive non-zero number"):
        calculate_sla_risk(10.0, 0.0, 10.0, 100.0)

    # Negative SLA limit
    with pytest.raises(ValueError, match="sla_limit must be a strictly positive non-zero number"):
        calculate_sla_risk(10.0, -24.0, 10.0, 100.0)

    # Negative queue depth
    with pytest.raises(ValueError, match="queue_depth cannot be negative"):
        calculate_sla_risk(10.0, 24.0, -5.0, 100.0)

    # Zero capacity (division by zero guard)
    with pytest.raises(ValueError, match="average_capacity must be a strictly positive non-zero number"):
        calculate_sla_risk(10.0, 24.0, 10.0, 0.0)

    # Negative citizen wait delta
    with pytest.raises(ValueError, match="citizen_wait_delta cannot be negative"):
        calculate_sla_risk(10.0, 24.0, 10.0, 100.0, citizen_wait_delta=-0.5)

    # Non-numeric input
    with pytest.raises(TypeError, match="'sla_limit' must be a numeric value"):
        calculate_sla_risk(10.0, "24h", 10.0, 100.0)  # type: ignore


def test_sla_calculation_latency_benchmark():
    """Measures single evaluation latency to verify sub-15ms performance requirement."""
    trials = 10000
    start = time.perf_counter()
    for _ in range(trials):
        calculate_sla_risk(15.2, 24.0, 78.0, 120.0, 0.25)
    total_time_ms = (time.perf_counter() - start) * 1000.0
    avg_latency_ms = total_time_ms / trials

    # Must be well below the 15ms handoff budget
    assert avg_latency_ms < 1.0, f"Average calculation latency ({avg_latency_ms:.4f}ms) exceeded 1ms target"
    print(f"\n[SLA Latency Benchmark] {trials} evaluations in {total_time_ms:.2f}ms (Avg: {avg_latency_ms:.5f}ms/op)")
