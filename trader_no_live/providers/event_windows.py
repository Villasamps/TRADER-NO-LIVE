"""Auditable post-snapshot event evaluation. Missing event times or identities are never guessed."""
from datetime import datetime, timezone


def _utc(value):
    if not isinstance(value, str) or not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(timezone.utc)


def evaluate_window(events, snapshot_timestamp_utc, window_end_utc):
    """Count uniquely identified corners/goals strictly after snapshot and at/before window end."""
    start, end = _utc(snapshot_timestamp_utc), _utc(window_end_utc)
    if start is None or end is None or end <= start:
        raise ValueError("snapshot and window end must be valid timezone-aware timestamps")
    corners = goals = 0
    included, excluded = [], []
    seen = set()
    for index, event in enumerate(events):
        provider = event.get("provider")
        event_id = event.get("provider_event_id")
        if not isinstance(provider, str) or not provider.strip() or not isinstance(event_id, str) or not event_id.strip():
            excluded.append({"event_index": index, "reason": "missing_or_invalid_event_identity"})
            continue
        key = (provider, event_id)
        if key in seen:
            excluded.append({"event": key, "reason": "duplicate_in_input"})
            continue
        seen.add(key)
        occurred = _utc(event.get("event_timestamp_utc"))
        if occurred is None:
            excluded.append({"event": key, "reason": "missing_or_invalid_event_timestamp"})
            continue
        if not (start < occurred <= end):
            excluded.append({"event": key, "reason": "outside_window"})
            continue
        kind = str(event.get("event_type", "")).lower()
        if kind == "corner":
            corners += 1
        elif kind == "goal":
            goals += 1
        else:
            excluded.append({"event": key, "reason": "event_type_not_in_outcome"})
            continue
        included.append(key)
    return {
        "corners_after_snapshot": corners,
        "goals_after_snapshot": goals,
        "outcome_A_2plus_corners": corners >= 2,
        "outcome_B_1plus_goal": goals >= 1,
        "outcome_C_both": corners >= 2 and goals >= 1,
        "included_event_ids": included,
        "excluded_events": excluded,
        "temporal_rule": "snapshot_timestamp_utc < event_timestamp_utc <= window_end_utc",
    }


def evaluate_match_clock_window(events, snapshot_match_clock_seconds, window_end_match_clock_seconds):
    """Evaluate events on the official match clock (not wall time or receipt time).

    match_clock_seconds must be the cumulative displayed football clock from kickoff,
    with period/added-time semantics already resolved by a provider-specific adapter.
    This function never derives it from minute-only data or receipt timestamps.
    """
    def valid_clock(value):
        return isinstance(value, int) and not isinstance(value, bool) and value >= 0

    if (not valid_clock(snapshot_match_clock_seconds)
            or not valid_clock(window_end_match_clock_seconds)
            or window_end_match_clock_seconds <= snapshot_match_clock_seconds):
        raise ValueError("snapshot and window end must be non-negative integer match-clock seconds")

    corners = goals = 0
    included, excluded, seen = [], [], set()
    for index, event in enumerate(events):
        provider = event.get("provider")
        event_id = event.get("provider_event_id")
        if not isinstance(provider, str) or not provider.strip() or not isinstance(event_id, str) or not event_id.strip():
            excluded.append({"event_index": index, "reason": "missing_or_invalid_event_identity"})
            continue
        key = (provider, event_id)
        if key in seen:
            excluded.append({"event": key, "reason": "duplicate_in_input"})
            continue
        seen.add(key)
        clock = event.get("match_clock_seconds")
        if not valid_clock(clock):
            excluded.append({"event": key, "reason": "missing_or_invalid_match_clock"})
            continue
        if not (snapshot_match_clock_seconds < clock <= window_end_match_clock_seconds):
            excluded.append({"event": key, "reason": "outside_window"})
            continue
        confirmation = event.get("confirmation")
        if confirmation == "cancelled":
            excluded.append({"event": key, "reason": "provider_marked_cancelled"})
            continue
        if confirmation == "tbd":
            excluded.append({"event": key, "reason": "provider_confirmation_pending"})
            continue
        kind = str(event.get("event_type", "")).lower()
        if kind == "corner":
            corners += 1
        elif kind == "goal":
            goals += 1
        else:
            excluded.append({"event": key, "reason": "event_type_not_in_outcome"})
            continue
        included.append(key)

    return {
        "corners_after_snapshot": corners,
        "goals_after_snapshot": goals,
        "outcome_A_2plus_corners": corners >= 2,
        "outcome_B_1plus_goal": goals >= 1,
        "outcome_C_both": corners >= 2 and goals >= 1,
        "included_event_ids": included,
        "excluded_events": excluded,
        "temporal_rule": "snapshot_match_clock_seconds < event_match_clock_seconds <= window_end_match_clock_seconds",
        "clock_basis": "official_cumulative_match_clock; never received_at_utc",
    }
