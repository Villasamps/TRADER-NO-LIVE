"""Authenticated provider coverage probe. Never prints credentials or raw payloads."""
import json
import os
import sys
from collections import Counter
from trader_no_live.providers import FiveDollarFootballProvider, ProviderError


def main():
    if not os.getenv("TRADER_NO_LIVE_5DOLLAR_API_KEY"):
        print("BLOCKED: TRADER_NO_LIVE_5DOLLAR_API_KEY is not configured.")
        return 2
    provider = None
    try:
        provider = FiveDollarFootballProvider()
        fixtures = provider.list_window_fixtures(status="all", per_page=50)
        live = provider.list_live_matches()
    except ProviderError as exc:
        print(f"PROVIDER_ERROR: {exc}")
        print(json.dumps({"request_history": provider.request_history if provider else []}))
        return 1

    status_counts = Counter(str(x.get("status") or "unknown") for x in fixtures)
    competition_counts = Counter(str((x.get("league") or {}).get("name") or "unknown") for x in fixtures)
    event_counts = Counter()
    event_time_shapes = Counter()
    stat_fields = set()
    sample = []
    for item in fixtures[:10]:
        events = item.get("events") or []
        stats = item.get("statistics") or {}
        stat_fields.update(stats.keys())
        for event in events:
            kind = str(event.get("type") or "unknown")
            event_counts[kind] += 1
            if isinstance(event.get("timestamp"), (int, float)):
                event_time_shapes["unix_timestamp"] += 1
            elif event.get("timestamp_utc") or event.get("time_utc"):
                event_time_shapes["utc_string"] += 1
            elif isinstance(event.get("minute"), int):
                event_time_shapes["minute_only"] += 1
            else:
                event_time_shapes["no_recognized_time_field"] += 1
        sample.append({
            "fixture_id_present": item.get("id") is not None,
            "league_name": (item.get("league") or {}).get("name"),
            "home_name_present": bool(((item.get("teams") or {}).get("home") or {}).get("name")),
            "away_name_present": bool(((item.get("teams") or {}).get("away") or {}).get("name")),
            "status": item.get("status"),
            "score_present": bool(item.get("goals")) and all(v is not None for v in (item.get("goals") or {}).values()),
            "corners_present": bool(item.get("corners")) and all(v is not None for v in (item.get("corners") or {}).values()),
            "statistics_fields": sorted(stats.keys()),
            "event_count": len(events),
            "event_types": sorted(set(str(e.get("type") or "unknown") for e in events)),
            "event_time_shapes": dict(Counter(
                "unix_timestamp" if isinstance(e.get("timestamp"), (int, float)) else
                "utc_string" if e.get("timestamp_utc") or e.get("time_utc") else
                "minute_only" if isinstance(e.get("minute"), int) else "no_recognized_time_field"
                for e in events)),
        })
    print(json.dumps({
        "provider": provider.name,
        "authenticated_request": True,
        "request_history": provider.request_history,
        "daily_window_fixture_count": len(fixtures),
        "live_fixture_count": len(live),
        "status_distribution": dict(status_counts),
        "competition_distribution": dict(competition_counts),
        "statistics_fields_observed": sorted(stat_fields),
        "event_type_counts_first_10_fixtures": dict(event_counts),
        "event_time_precision_observed": dict(event_time_shapes),
        "sample_field_presence_only": sample,
        "raw_payloads_printed": False,
        "temporal_assessment": "Minute-only events cannot prove strict post-snapshot occurrence at 30/78-minute checkpoints; absolute event timestamps are required.",
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
