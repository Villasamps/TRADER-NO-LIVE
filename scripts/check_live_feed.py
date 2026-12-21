"""Safe authenticated smoke test; never prints credentials or raw provider payloads."""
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
        fixtures = provider.list_live_matches()
    except ProviderError as exc:
        print(f"PROVIDER_ERROR: {exc}")
        return 1
    periods = Counter(str(item.get("status_code") or "unknown") for item in fixtures)
    sample = []
    for item in fixtures[:5]:
        snap = provider.normalize_snapshot(item)
        sample.append({
            "match_id_present": bool(snap.match_id),
            "home_name_present": bool(snap.home_name),
            "away_name_present": bool(snap.away_name),
            "minute_present": snap.minute is not None,
            "period": snap.period,
            "score_present": snap.home_goals is not None and snap.away_goals is not None,
            "corners_present": snap.home_corners is not None and snap.away_corners is not None,
            "competition_id_present": bool(item.get("competition_id")),
        })
    print(json.dumps({
        "provider": provider.name,
        "authenticated_request": True,
        "live_fixture_count": len(fixtures),
        "status_code_distribution": dict(periods),
        "sample_field_presence_only": sample,
        "raw_payloads_printed": False,
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
