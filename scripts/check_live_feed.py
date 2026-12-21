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
    try:
        provider = FiveDollarFootballProvider()
        fixtures = provider.list_window_fixtures(status="all", per_page=50)
        live = provider.list_live_matches()
    except ProviderError as exc:
        print(f"PROVIDER_ERROR: {exc}")
        return 1

    status_counts = Counter(str(x.get("status") or "unknown") for x in fixtures)
    event_counts = Counter()
    event_minute_counts = Counter()
    sample = []
    for item in fixtures[:10]:
        events = item.get("events") or []
        stats = item.get("statistics") or {}
        for event in events:
            event_counts[str(event.get("type") or "unknown")] += 1
            if isinstance(event.get("minute"), int):
                event_minute_counts[str(event.get("type") or "unknown")] += 1
        sample.append({
            "fixture_id_present": item.get("id") is not None,
            "league_name_present": bool((item.get("league") or {}).get("name")),
            "home_name_present": bool(((item.get("teams") or {}).get("home") or {}).get("name")),
            "away_name_present": bool(((item.get("teams") or {}).get("away") or {}).get("name")),
            "status": item.get("status"),
            "score_present": all(v is not None for v in (item.get("goals") or {}).values()) and bool(item.get("goals")),
            "corners_present": all(v is not None for v in (item.get("corners") or {}).values()) and bool(item.get("corners")),
            "statistics_fields": sorted(stats.keys()),
            "event_count": len(events),
            "events_with_minute": sum(isinstance(e.get("minute"), int) for e in events),
            "event_types": sorted(set(str(e.get("type") or "unknown") for e in events)),
        })
    print(json.dumps({
        "provider": provider.name,
        "authenticated_request": True,
        "daily_window_fixture_count": len(fixtures),
        "live_fixture_count": len(live),
        "status_distribution": dict(status_counts),
        "event_type_counts_first_10_fixtures": dict(event_counts),
        "event_types_with_minute_first_10_fixtures": dict(event_minute_counts),
        "sample_field_presence_only": sample,
        "raw_payloads_printed": False,
        "timestamp_precision_note": "The provider example exposes event minute integers; exact seconds/timestamps must be separately verified.",
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
