"""Append-only JSONL persistence for normalized snapshots/events."""
import json
from pathlib import Path
class JsonlStore:
    def __init__(self, directory):
        self.directory = Path(directory)
        self.directory.mkdir(parents=True, exist_ok=True)
    def append(self, stream, record):
        if stream not in {"snapshots", "events"}: raise ValueError("stream must be snapshots or events")
        path = self.directory / f"{stream}.jsonl"
        with path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n")
        return path
