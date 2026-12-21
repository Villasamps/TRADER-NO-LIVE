"""Append-only event revision ledger; latest revision controls active state."""
import json
from pathlib import Path


class EventLedger:
    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def append_revision(self, provider, provider_event_id, payload, status="active"):
        if not isinstance(provider, str) or not provider.strip():
            raise ValueError("provider must be a non-empty string")
        if not isinstance(provider_event_id, str) or not provider_event_id.strip():
            raise ValueError("provider_event_id must be a non-empty stable identifier")
        if status not in {"active", "retracted"}:
            raise ValueError("status must be active or retracted")
        record = {"provider": provider, "provider_event_id": provider_event_id,
                  "status": status, "payload": payload}
        with self.path.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps(record, ensure_ascii=False, sort_keys=True) + "\\n")
        return record

    def current_events(self):
        latest = {}
        if not self.path.exists():
            return []
        with self.path.open(encoding="utf-8") as stream:
            for line in stream:
                if not line.strip():
                    continue
                item = json.loads(line)
                latest[(item["provider"], item["provider_event_id"])] = item
        return [item["payload"] for item in latest.values() if item["status"] == "active"]
