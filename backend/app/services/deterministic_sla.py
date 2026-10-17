"""Deterministic SLA Risk Engine and Explainability Service.

Implements Section 4.4 statutory heuristic calculation formula:
RiskScore = clamp(0, 100, (stage_dwell_time / SLA_limit * 50) + 
                          (queue_depth / average_capacity * 30) + 
                          (citizen_wait_delta * 20))
"""

from dataclasses import dataclass, field
from typing import List, Optional


@dataclass(frozen=True)
class RiskFactorBreakdown:
    """Detailed contribution of a single SLA risk factor."""

    name: str
    factor: str
    penalty: float
    weight_max: float
    metric_value: float
    threshold: float
    unit: str

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "factor": self.factor,
            "penalty": round(self.penalty, 1),
            "weight_max": self.weight_max,
            "metric_value": self.metric_value,
            "threshold": self.threshold,
            "unit": self.unit,
        }


@dataclass
class SlaRiskAssessment:
    """Comprehensive explainable SLA risk assessment."""

    dossier_id: str
    risk_score: int
    raw_score: float
    severity: str
    factors: List[RiskFactorBreakdown]
    recommended_action: str
    action_type: str

    def to_dict(self) -> dict:
        return {
            "dossier_id": self.dossier_id,
            "risk_score": self.risk_score,
            "raw_score": round(self.raw_score, 2),
            "severity": self.severity,
            "factors": [f.to_dict() for f in self.factors],
            "recommended_action": self.recommended_action,
            "action_type": self.action_type,
        }


def calculate_sla_risk(
    stage_dwell_time: float,
    sla_limit: float,
    queue_depth: float,
    average_capacity: float,
    citizen_wait_delta: Optional[float] = 0.0,
    dossier_id: str = "",
    service_name: str = "Government Service",
) -> SlaRiskAssessment:
    """Calculates a deterministic 0-100 SLA Risk Score with full factor explainability.

    Formula:
        RiskScore = clamp(0, 100, (T_stage / SLA_limit * 50) + 
                                  (Queue_depth / Avg_capacity * 30) + 
                                  (CitizenWaitDelta * 20))

    Parameters:
    -----------
    stage_dwell_time : float
        Units: Hours elapsed in the current workflow stage.
        Valid Range: [0.0, inf). Must not be negative.
    sla_limit : float
        Units: Hours statutory cap/limit for the current stage.
        Valid Range: (0.0, inf). Must be strictly positive (> 0.0).
    queue_depth : float | int
        Units: Number of pending applications in the desk/department queue.
        Valid Range: [0.0, inf). Must not be negative.
    average_capacity : float | int
        Units: Standard throughput capacity of the desk/department queue.
        Valid Range: (0.0, inf). Must be strictly positive (> 0.0).
    citizen_wait_delta : float, optional
        Units: Dimensionless normalized ratio of cumulative delay beyond expectation
               (e.g., max(0.0, (total_elapsed - statutory_target) / statutory_target)).
        Valid Range: [0.0, inf). Defaults to 0.0 if not provided. Must not be negative.
    dossier_id : str, optional
        Unique application identifier (e.g. 'SG-2025-8914').
    service_name : str, optional
        Human-readable service title.

    Returns:
    --------
    SlaRiskAssessment with bounded risk_score (0-100), factors breakdown, and actionable recommendation.

    Raises:
    -------
    ValueError: If any input violates boundary, non-negativity, or strictly positive divisor constraints.
    TypeError: If non-numeric types are supplied.
    """
    # 1. Type validation
    for val, name in [
        (stage_dwell_time, "stage_dwell_time"),
        (sla_limit, "sla_limit"),
        (queue_depth, "queue_depth"),
        (average_capacity, "average_capacity"),
    ]:
        if not isinstance(val, (int, float)):
            raise TypeError(f"'{name}' must be a numeric value, got {type(val).__name__}")

    # Citizen wait delta defaults to 0.0 if None
    if citizen_wait_delta is None:
        citizen_wait_delta = 0.0
    elif not isinstance(citizen_wait_delta, (int, float)):
        raise TypeError(
            f"'citizen_wait_delta' must be a numeric value or None, got {type(citizen_wait_delta).__name__}"
        )

    # 2. Boundary and non-negativity validation
    if stage_dwell_time < 0.0:
        raise ValueError(
            f"stage_dwell_time cannot be negative; received {stage_dwell_time}"
        )

    if sla_limit <= 0.0:
        raise ValueError(
            f"sla_limit must be a strictly positive non-zero number; received {sla_limit}"
        )

    if queue_depth < 0.0:
        raise ValueError(
            f"queue_depth cannot be negative; received {queue_depth}"
        )

    if average_capacity <= 0.0:
        raise ValueError(
            f"average_capacity must be a strictly positive non-zero number; received {average_capacity}"
        )

    if citizen_wait_delta < 0.0:
        raise ValueError(
            f"citizen_wait_delta cannot be negative; received {citizen_wait_delta}"
        )

    # 3. Factor calculations (50% Stage dwell, 30% Queue pressure, 20% Citizen wait delta)
    stage_ratio = stage_dwell_time / sla_limit
    stage_raw_penalty = stage_ratio * 50.0

    queue_ratio = queue_depth / average_capacity
    queue_raw_penalty = queue_ratio * 30.0

    wait_raw_penalty = citizen_wait_delta * 20.0

    raw_score = stage_raw_penalty + queue_raw_penalty + wait_raw_penalty
    bounded_score = int(round(max(0.0, min(100.0, raw_score))))

    # 4. Detailed factor breakdowns
    factors: List[RiskFactorBreakdown] = []

    # Factor 1: Stage Dwell Time
    if stage_dwell_time > sla_limit:
        dwell_desc = f"Stage dwell time exceeded statutory cap ({stage_dwell_time:.1f}h vs {sla_limit:.1f}h limit)"
    else:
        dwell_desc = f"Stage dwell time on track ({stage_dwell_time:.1f}h of {sla_limit:.1f}h cap)"

    factors.append(
        RiskFactorBreakdown(
            name="STAGE_DWELL",
            factor=dwell_desc,
            penalty=round(stage_raw_penalty, 1),
            weight_max=50.0,
            metric_value=round(stage_dwell_time, 2),
            threshold=round(sla_limit, 2),
            unit="hours",
        )
    )

    # Factor 2: Queue Depth / Capacity
    utilization_pct = round(queue_ratio * 100.0, 1)
    if queue_ratio > 1.0:
        queue_desc = f"Assigned desk load operating at {utilization_pct}% capacity ({int(queue_depth)} queued vs {int(average_capacity)} target)"
    else:
        queue_desc = f"Desk queue nominal at {utilization_pct}% capacity ({int(queue_depth)}/{int(average_capacity)} active)"

    factors.append(
        RiskFactorBreakdown(
            name="QUEUE_PRESSURE",
            factor=queue_desc,
            penalty=round(queue_raw_penalty, 1),
            weight_max=30.0,
            metric_value=round(queue_depth, 1),
            threshold=round(average_capacity, 1),
            unit="applications",
        )
    )

    # Factor 3: Citizen Wait Delta
    if citizen_wait_delta > 0.0:
        wait_desc = f"Citizen wait delta elevated by {citizen_wait_delta * 100.0:.1f}% beyond statutory expectation"
    else:
        wait_desc = "Citizen journey within standard expected timeline"

    factors.append(
        RiskFactorBreakdown(
            name="CITIZEN_WAIT_DELTA",
            factor=wait_desc,
            penalty=round(wait_raw_penalty, 1),
            weight_max=20.0,
            metric_value=round(citizen_wait_delta, 3),
            threshold=0.0,
            unit="ratio",
        )
    )

    # 5. Severity classification & prescriptive self-healing actions
    if bounded_score >= 85:
        severity = "BREACHED" if stage_dwell_time >= sla_limit else "CRITICAL"
        recommended_action = "Self-Healing: Auto-reallocate to alternate officer desk node"
        action_type = "EXECUTE_REROUTE"
    elif bounded_score >= 65:
        severity = "AT_RISK"
        recommended_action = "Expedite Priority: Bump dossier to head of validation queue"
        action_type = "EXPEDITE_PRIORITY"
    elif bounded_score >= 40:
        severity = "ELEVATED"
        recommended_action = "Monitor: Queue telemetry flagged for supervisor review"
        action_type = "MONITOR"
    else:
        severity = "NOMINAL"
        recommended_action = "Nominal: Proceeding through statutory pipeline without intervention"
        action_type = "MONITOR"

    return SlaRiskAssessment(
        dossier_id=dossier_id,
        risk_score=bounded_score,
        raw_score=raw_score,
        severity=severity,
        factors=factors,
        recommended_action=recommended_action,
        action_type=action_type,
    )
