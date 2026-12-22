"""Pure normalizer for STATSCORE Soccer important-incidents payloads.

No network client or credential is included. Live use remains blocked until a
contracted token and real-match samples are validated.
"""
from datetime import datetime, timezone

INCIDENT_TYPES = {408: "corner", 413: "goal"}
PERIODS = {33: "first_half", 34: "second_half", 35: "extra_time_first_half", 36: "extra_time_second_half"}


def normalize_statscore_important_incident(match_id, raw, received_at_utc=None):
    """Map a documented important-incidents row to the provider-neutral event shape.

    STATSCORE's minute/second are match-clock values. Its occurred_at/ut fields
    are record/delivery timestamps and are deliberately not mapped to
    event_timestamp_utc.
    """
    if not isinstance(raw, dict):
        raise ValueError("incident payload must be an object")
    event_id = raw.get("id")
    if event_id is None or not str(event_id).strip():
        raise ValueError("STATSCORE incident id is required for stable identity")
    incident_id = raw.get("incident_id")
    if isinstance(incident_id, bool) or not isinstance(incident_id, int):
        raise ValueError("incident_id must be an integer")
    event_type = INCIDENT_TYPES.get(incident_id)
    if event_type is None:
        return None

    minute, second = raw.get("minute"), raw.get("second")
    if (isinstance(minute, bool) or not isinstance(minute, int) or minute < 0
            or isinstance(second, bool) or not isinstance(second, int) or not 0 <= second < 60):
        raise ValueError("minute and second must be valid integer match-clock fields")

    received = received_at_utc or datetime.now(timezone.utc).isoformat()
    phase_id = raw.get("event_status_id")
    if phase_id not in PERIODS:
        raise ValueError("event_status_id must identify a known match period")
    return {
        "provider": "statscore",
        "provider_event_id": str(event_id),
        "match_id": str(match_id),
        "event_type": event_type,
        "team_id": raw.get("participant_id"),
        "team_name": raw.get("participant_name"),
        "period": PERIODS.get(phase_id),
        "period_id": phase_id,
        "clock_minute": minute,
        "clock_second": second,
        "match_clock_seconds": minute * 60 + second,
        "event_timestamp_utc": None,
        "provider_recorded_at": raw.get("ut"),
        "provider_occurred_at_field": raw.get("occurred_at"),
        "confirmation": raw.get("confirmation"),
        "received_at_utc": received,
        "time_precision": "match_clock_second",
        "raw": raw,
    }
