"""Historical event import adapters. Raw source records are retained; aggregates never become events."""
from __future__ import annotations
import hashlib, json
from datetime import datetime, timezone
from typing import Any

def _name(value):
    if isinstance(value, dict): return str(value.get("name") or value.get("label") or "")
    return str(value or "")

def _hash(value):
    raw=json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(",",":"))
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()

def _kind(source,event):
    typ=_name(event.get("type") or event.get("kind_name") or event.get("eventName") or event.get("event_type")).lower()
    subtype=_name(event.get("subEventName") or event.get("sub_event") or event.get("subtype")).lower()
    outcome=_name((event.get("shot") or {}).get("outcome") if isinstance(event.get("shot"),dict) else event.get("outcome")).lower()
    if source=="statsbomb":
        if typ=="pass" and _name((event.get("pass") or {}).get("type")).lower()=="corner": return "corner"
        if typ=="shot" and outcome=="goal": return "goal"
    elif source=="wyscout":
        if "corner" in subtype or typ=="corner": return "corner"
        if "goal" in subtype or (typ=="shot" and "goal" in outcome): return "goal"
    elif source=="goalapi":
        if typ=="corner": return "corner"
        if typ in {"goal","penalty goal","own goal"}: return "goal"
    elif source=="cornerflick":
        if typ=="corner": return "corner"
        if typ in {"goal","penalty"}: return "goal"
    elif source=="totalcorner":
        if typ=="corner": return "corner"
        if typ in {"goal","penalty","penalty goal"}: return "goal"
    return None

def normalize_event(source: str, match: dict[str,Any], event: dict[str,Any], received_at_utc: str|None=None):
    source=source.lower()
    if source not in {"cornerflick","statsbomb","wyscout","goalapi","totalcorner"}: raise ValueError("unsupported source")
    kind=_kind(source,event)
    if kind is None: return None
    match_id=str(match.get("id") or match.get("match_id") or match.get("wyId") or "")
    if not match_id: raise ValueError("stable source match identifier is required")
    minute=event.get("minute")
    if minute is None and source=="wyscout" and event.get("eventSec") is not None: minute=int(float(event["eventSec"])//60)
    extra=event.get("extra")
    if extra is None: extra=event.get("injury_time")
    if extra is None: extra=event.get("added_time")
    period_raw=event.get("period") or event.get("matchPeriod")
    if isinstance(period_raw,dict): period_raw=period_raw.get("name") or period_raw.get("id")
    side=event.get("team_side") or event.get("side") or event.get("team")
    if isinstance(side,dict): side=side.get("name") or side.get("id")
    source_id=event.get("id") or event.get("event_id") or event.get("uuid")
    identity=str(source_id) if source_id is not None else _hash(event)
    source_timestamp=event.get("timestamp") or event.get("event_timestamp") or event.get("date")
    event_utc=None
    precision="period_clock_or_minute_only"
    if isinstance(source_timestamp,str) and ("T" in source_timestamp or source_timestamp.endswith("Z")):
        event_utc=source_timestamp
        precision="source_absolute_timestamp"
    source_clock=event.get("clock") or event.get("time") or event.get("timestamp")
    if source=="statsbomb" and event.get("timestamp"):
        source_clock=event["timestamp"]; event_utc=None; precision="period_relative_timestamp"
    elif source=="wyscout" and event.get("eventSec") is not None:
        source_clock=event["eventSec"]; event_utc=None; precision="period_elapsed_seconds"
    elif source=="goalapi":
        source_clock={"minute":minute,"injury_time":extra}
    received=received_at_utc or datetime.now(timezone.utc).isoformat()
    return {"provider":source,"provider_event_id":identity,"match_id":match_id,"event_type":kind,
      "team_side":str(side) if side is not None else None,"period":str(period_raw) if period_raw is not None else None,
      "clock_minute":int(minute) if minute is not None else None,
      "added_time_minute":int(extra) if extra is not None else None,
      "clock_second":event.get("second") if source=="statsbomb" else None,
      "source_timestamp":source_timestamp,"source_clock":source_clock,
      "event_timestamp_utc":event_utc,"time_precision":precision,"received_at_utc":received,
      "raw":event,"raw_sha256":_hash(event),"match_identity_source":"source_match_id","import_status":"staging_only"}

def normalize_match_events(source,match,events,received_at_utc=None):
    return [row for event in (events or []) if (row:=normalize_event(source,match,event,received_at_utc)) is not None]

def deduplicate(events):
    seen=set(); out=[]
    for event in events:
        key=(event["provider"],event["match_id"],event["provider_event_id"])
        if key not in seen: seen.add(key); out.append(event)
    return out
