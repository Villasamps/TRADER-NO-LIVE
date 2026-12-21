"""Bounded read-only live observer. Raw provider objects are retained in private-run artifacts."""
import argparse
import hashlib
import json
import os
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from trader_no_live.providers import FiveDollarFootballProvider, ProviderError


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def canonical_hash(value):
    blob = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()


def event_identity(match_id, event):
    # Prefer a provider event ID when present. Without one, use the full payload
    # hash so two same-type/same-team corners are never merged accidentally.
    provider_id = next((event.get(k) for k in ("id", "event_id", "uuid") if event.get(k) is not None), None)
    identity = {"provider_event_id": str(provider_id)} if provider_id is not None else {
        "payload_sha256": canonical_hash(event)
    }
    return str(match_id) + ":" + canonical_hash(identity)


def append_jsonl(path, record):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as stream:
        stream.write(json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n")


def observe(fixtures, received_at, previous):
    """Return immutable snapshots, event observations and change audit records."""
    snapshots, events, changes = [], [], []
    current = {}
    observed_match_ids = {str(f.get('id', '')) for f in fixtures if f.get('id') is not None}
    for fixture in fixtures:
        match_id = str(fixture.get("id", ""))
        if not match_id:
            continue
        raw_hash = canonical_hash(fixture)
        snapshots.append({
            "provider": "5dollarfootballapi",
            "match_id": match_id,
            "received_at_utc": received_at,
            "provider_status": fixture.get("status"),
            "provider_status_code": fixture.get("status_code"),
            "provider_minute": fixture.get("minute"),
            "clock_seconds": None,
            "clock_precision": "provider_status_code_only",
            "raw_sha256": raw_hash,
            "raw_payload": fixture,
        })
        for event in fixture.get("events") or []:
            key = event_identity(match_id, event)
            digest = canonical_hash(event)
            current[key] = {"match_id": match_id, "payload_sha256": digest, "raw": event}
            old = previous.get(key)
            if old is None:
                change = "first_seen"
            elif old.get("payload_sha256") == digest:
                change = "unchanged_repeat"
            else:
                change = "payload_changed_same_heuristic_identity"
            events.append({
                "provider": "5dollarfootballapi",
                "match_id": match_id,
                "heuristic_event_key": key,
                "received_at_utc": received_at,
                "event_type": event.get("type"),
                "event_minute": event.get("minute"),
                "event_second": None,
                "event_timestamp_utc": None,
                "time_precision": "minute_only" if isinstance(event.get("minute"), int) else "no_event_time",
                "payload_sha256": digest,
                "observation": change,
                "raw_event": event,
            })
            if change != "unchanged_repeat":
                changes.append({"received_at_utc": received_at, "match_id": match_id,
                                "heuristic_event_key": key, "change": change,
                                "old_payload_sha256": old.get("payload_sha256") if old else None,
                                "new_payload_sha256": digest})
    for key, old in previous.items():
        if key not in current and old['match_id'] in observed_match_ids:
            changes.append({"received_at_utc": received_at, "match_id": old["match_id"],
                            "heuristic_event_key": key, "change": "not_seen_in_this_complete_poll",
                            "old_payload_sha256": old.get("payload_sha256"),
                            "provider_retraction_confirmed": False})
    return snapshots, events, changes, current


def run(args):
    if not os.getenv("TRADER_NO_LIVE_5DOLLAR_API_KEY"):
        print("BLOCKED: missing repository secret TRADER_NO_LIVE_5DOLLAR_API_KEY")
        return 2
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    provider = FiveDollarFootballProvider(timeout=20)
    previous, seen_competitions = {}, Counter()
    summary = {"polls": 0, "live_fixtures_seen": 0, "competitions": {},
               "event_observations": 0, "event_changes": 0, "request_history": []}
    for cycle in range(args.cycles):
        received = utc_now()
        try:
            fixtures = provider.list_live_matches(max_pages=args.max_pages)
        except ProviderError as exc:
            append_jsonl(out / "errors.jsonl", {"received_at_utc": received, "error": str(exc),
                                                "request_history": provider.request_history})
            summary["request_history"].extend(provider.request_history)
            print("PROVIDER_ERROR:", str(exc))
            if cycle + 1 < args.cycles:
                time.sleep(args.interval)
                continue
            break
        snapshots, events, changes, current = observe(fixtures, received, previous)
        for row in snapshots:
            append_jsonl(out / "snapshots.jsonl", row)
            league = ((row["raw_payload"].get("league") or {}).get("name") or "unknown")
            seen_competitions[league] += 1
        for row in events:
            append_jsonl(out / "event_observations.jsonl", row)
        for row in changes:
            append_jsonl(out / "event_changes.jsonl", row)
        previous = current
        summary["polls"] += 1
        summary["live_fixtures_seen"] += len(fixtures)
        summary["event_observations"] += len(events)
        summary["event_changes"] += len(changes)
        request_count = len(provider.request_history)
        summary["request_history"].extend(provider.request_history)
        provider.request_history = []
        print(json.dumps({"poll": cycle + 1, "received_at_utc": received,
                          "live_fixture_count": len(fixtures),
                          "competition_names": sorted({((x.get("league") or {}).get("name") or "unknown") for x in fixtures}),
                          "pagination_request_count": request_count,
                          "event_observations": len(events)}, ensure_ascii=False))
        if cycle + 1 < args.cycles:
            time.sleep(args.interval)
    summary["competitions"] = dict(seen_competitions)
    summary["raw_payloads_preserved"] = True
    summary["raw_payloads_printed_to_log"] = False
    summary["event_ids"] = "heuristic; provider immutable event ID not documented in sample"
    summary["retraction_rule"] = "disappearance is logged, never treated as confirmed provider retraction"
    summary["temporal_rule"] = "minute-only events are ineligible for strict post-snapshot settlement"
    (out / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "request_history"}, ensure_ascii=False))
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cycles", type=int, default=65)
    parser.add_argument("--interval", type=int, default=300)
    parser.add_argument("--max-pages", type=int, default=3)
    parser.add_argument("--out", default="live-observation")
    args = parser.parse_args()
    if args.cycles < 1 or args.interval < 1 or not 1 <= args.max_pages <= 10:
        parser.error("cycles/interval must be positive and max-pages must be 1..10")
    return run(args)


if __name__ == "__main__":
    raise SystemExit(main())
