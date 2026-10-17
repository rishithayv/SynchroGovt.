"""Thread-safe Audit Ledger Appending and Verification Service.

Ensures continuous cryptographic hash chain integrity under concurrent access.
"""

import json
import threading
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models.audit_log import AuditLedger
from app.services.seed_synthetic import calculate_audit_hash

_audit_lock = threading.Lock()
GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000"


def append_audit_event(
    session: Session,
    actor_entity: str,
    actor_category: str,
    event_type: str,
    target_ref: str,
    result_status: str,
    payload_dict: Dict[str, Any],
    execution_node: str = "DEL-PROD-01",
    duration_ms: Optional[float] = None,
) -> AuditLedger:
    """Appends an immutable audit event to the ledger with unbroken hash chaining.

    Protected by a process-level re-entrant lock to ensure strictly sequential
    hash-chain computation even across concurrent asynchronous requests.
    """
    with _audit_lock:
        last_rec = (
            session.query(AuditLedger)
            .order_by(AuditLedger.id.desc())
            .first()
        )

        if last_rec and "-" in last_rec.id:
            try:
                last_num = int(last_rec.id.split("-")[1])
                next_num = last_num + 1
            except ValueError:
                next_num = 10001
            prev_hash = last_rec.cryptographic_hash
        else:
            next_num = 10001
            prev_hash = GENESIS_HASH

        event_id = f"EVT-{next_num}"
        now = datetime.now(timezone.utc)

        # Ensure event_id is also reflected in payload
        if "event_id" not in payload_dict:
            payload_dict["event_id"] = event_id

        payload_json = json.dumps(payload_dict, sort_keys=True)

        chain_hash = calculate_audit_hash(
            prev_hash=prev_hash,
            event_id=event_id,
            timestamp=now,
            actor_entity=actor_entity,
            event_type=event_type,
            payload_json=payload_json,
        )

        audit_entry = AuditLedger(
            id=event_id,
            timestamp=now,
            actor_entity=actor_entity,
            actor_category=actor_category,
            event_type=event_type,
            target_ref=target_ref,
            result_status=result_status,
            execution_node=execution_node,
            duration_ms=duration_ms,
            cryptographic_hash=chain_hash,
            payload_json=payload_json,
        )
        session.add(audit_entry)
        session.flush()

        return audit_entry


def verify_audit_ledger_integrity(session: Session) -> Dict[str, Any]:
    """Executes read-only cryptographic verification of the SHA-256 audit ledger hash chain.

    Recomputes hashes sequentially from genesis root using the exact canonicalization
    formula. Strictly read-only: does NOT modify, repair, regenerate, or reseal records.

    Returns structured dictionary:
    - is_intact: bool
    - status: "VERIFIED_INTACT" | "TAMPER_DETECTED" | "VERIFICATION_ERROR"
    - total_records: int
    - verified_records: int
    - genesis_hash: str
    - latest_hash: Optional[str]
    - compromised_record_id: Optional[str]
    - compromised_index: Optional[int]
    - reason: str
    - verified_at: str (ISO)
    """
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    try:
        # Retrieve all records in deterministic chain order
        records = session.query(AuditLedger).order_by(AuditLedger.id.asc()).all()
        total = len(records)

        # 1. Handle empty ledger
        if total == 0:
            return {
                "is_intact": True,
                "status": "VERIFIED_INTACT",
                "total_records": 0,
                "verified_records": 0,
                "genesis_hash": GENESIS_HASH,
                "latest_hash": None,
                "compromised_record_id": None,
                "compromised_index": None,
                "reason": "Audit ledger is empty; genesis state intact with zero recorded mutations.",
                "verified_at": now_iso,
            }

        prev_hash = GENESIS_HASH

        for idx, rec in enumerate(records):
            # 2. Check for missing or malformed cryptographic seal
            if (
                not rec.cryptographic_hash
                or not isinstance(rec.cryptographic_hash, str)
                or len(rec.cryptographic_hash) != 64
            ):
                return {
                    "is_intact": False,
                    "status": "TAMPER_DETECTED",
                    "total_records": total,
                    "verified_records": idx,
                    "genesis_hash": GENESIS_HASH,
                    "latest_hash": prev_hash if idx > 0 else None,
                    "compromised_record_id": rec.id,
                    "compromised_index": idx,
                    "reason": f"Tamper detected at record index {idx} (ID: {rec.id}). Malformed or missing cryptographic hash seal.",
                    "verified_at": now_iso,
                }

            # 3. Check for missing mandatory integrity fields
            if rec.timestamp is None or rec.payload_json is None:
                return {
                    "is_intact": False,
                    "status": "TAMPER_DETECTED",
                    "total_records": total,
                    "verified_records": idx,
                    "genesis_hash": GENESIS_HASH,
                    "latest_hash": prev_hash if idx > 0 else None,
                    "compromised_record_id": rec.id,
                    "compromised_index": idx,
                    "reason": f"Tamper detected at record index {idx} (ID: {rec.id}). Corrupted timestamp or payload context.",
                    "verified_at": now_iso,
                }

            # 4. Recompute hash using exact canonical formula
            expected_hash = calculate_audit_hash(
                prev_hash=prev_hash,
                event_id=rec.id,
                timestamp=rec.timestamp,
                actor_entity=rec.actor_entity or "",
                event_type=rec.event_type or "",
                payload_json=rec.payload_json,
            )

            # 5. Verify seal match
            if rec.cryptographic_hash != expected_hash:
                return {
                    "is_intact": False,
                    "status": "TAMPER_DETECTED",
                    "total_records": total,
                    "verified_records": idx,
                    "genesis_hash": GENESIS_HASH,
                    "latest_hash": prev_hash if idx > 0 else None,
                    "compromised_record_id": rec.id,
                    "compromised_index": idx,
                    "reason": (
                        f"Tamper detected at record index {idx} (ID: {rec.id}). "
                        f"Stored hash {rec.cryptographic_hash[:12]}... does not match calculated {expected_hash[:12]}..."
                    ),
                    "verified_at": now_iso,
                }

            prev_hash = rec.cryptographic_hash

        # 6. Chain is completely intact
        return {
            "is_intact": True,
            "status": "VERIFIED_INTACT",
            "total_records": total,
            "verified_records": total,
            "genesis_hash": GENESIS_HASH,
            "latest_hash": records[-1].cryptographic_hash,
            "compromised_record_id": None,
            "compromised_index": None,
            "reason": f"Successfully verified unbroken SHA-256 hash chain across {total} audit entries.",
            "verified_at": now_iso,
        }

    except Exception as e:
        return {
            "is_intact": False,
            "status": "VERIFICATION_ERROR",
            "total_records": 0,
            "verified_records": 0,
            "genesis_hash": GENESIS_HASH,
            "latest_hash": None,
            "compromised_record_id": None,
            "compromised_index": None,
            "reason": f"Verification unavailable due to operational error: {str(e)}",
            "verified_at": now_iso,
        }


def get_audit_summary_stats(session: Session) -> Dict[str, Any]:
    """Returns actual aggregate counts from the audit ledger without fabricating numbers."""
    from sqlalchemy import func

    total_events = session.query(func.count(AuditLedger.id)).scalar() or 0

    cat_rows = (
        session.query(AuditLedger.actor_category, func.count(AuditLedger.id))
        .group_by(AuditLedger.actor_category)
        .all()
    )
    category_counts = {cat: count for cat, count in cat_rows}

    status_rows = (
        session.query(AuditLedger.result_status, func.count(AuditLedger.id))
        .group_by(AuditLedger.result_status)
        .all()
    )
    status_counts = {st: count for st, count in status_rows}

    unique_actors = (
        session.query(func.count(func.distinct(AuditLedger.actor_entity))).scalar() or 0
    )

    return {
        "total_events": total_events,
        "category_counts": category_counts,
        "status_counts": status_counts,
        "unique_actors": unique_actors,
    }

