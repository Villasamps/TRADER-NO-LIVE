"""Append-only SQLite persistence for audit-ready live observations.

This local store is suitable for CI, controlled experiments and single-runner
observation. It is not a shared/cloud database and does not replace a managed
central store for multi-device production use.
"""
import hashlib
import json
import sqlite3
from pathlib import Path


class SQLiteStore:
    """Transactional append-only store for snapshots and event revisions."""

    ALLOWED_STREAMS = {"snapshots", "events"}

    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    def _connect(self):
        connection = sqlite3.connect(self.path, timeout=30)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 30000")
        return connection

    def _initialize(self):
        with self._connect() as connection:
            connection.execute("PRAGMA journal_mode = WAL")
            connection.execute("PRAGMA synchronous = FULL")
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS observations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    stream TEXT NOT NULL CHECK(stream IN ('snapshots', 'events')),
                    provider TEXT NOT NULL,
                    match_id TEXT NOT NULL,
                    entity_id TEXT,
                    observed_at_utc TEXT NOT NULL,
                    status TEXT,
                    payload_json TEXT NOT NULL,
                    payload_sha256 TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_observations_match
                    ON observations(match_id, stream, id);
                CREATE INDEX IF NOT EXISTS idx_observations_event_identity
                    ON observations(provider, entity_id, id)
                    WHERE stream = 'events';
                CREATE TRIGGER IF NOT EXISTS observations_no_update
                    BEFORE UPDATE ON observations
                    BEGIN SELECT RAISE(ABORT, 'observations are append-only'); END;
                CREATE TRIGGER IF NOT EXISTS observations_no_delete
                    BEFORE DELETE ON observations
                    BEGIN SELECT RAISE(ABORT, 'observations are append-only'); END;
                """
            )

    @staticmethod
    def _canonical_payload(record):
        if not isinstance(record, dict):
            raise ValueError("record must be a dictionary")
        try:
            return json.dumps(record, ensure_ascii=False, sort_keys=True,
                              separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError) as exc:
            raise ValueError("record must contain JSON-safe finite values") from exc

    def append(self, stream, record):
        if stream not in self.ALLOWED_STREAMS:
            raise ValueError("stream must be snapshots or events")
        payload_json = self._canonical_payload(record)
        provider = record.get("provider")
        match_id = record.get("match_id")
        observed_at = record.get("observed_at_utc") or record.get("received_at_utc")
        if not all(isinstance(value, str) and value.strip()
                   for value in (provider, match_id, observed_at)):
            raise ValueError("record requires non-empty provider, match_id and observation time")
        entity_id = record.get("provider_event_id") if stream == "events" else None
        if stream == "events" and (not isinstance(entity_id, str) or not entity_id.strip()):
            raise ValueError("event record requires a stable provider_event_id")
        digest = hashlib.sha256(payload_json.encode("utf-8")).hexdigest()
        status = record.get("status") if stream == "events" else None
        with self._connect() as connection:
            cursor = connection.execute(
                """INSERT INTO observations
                   (stream, provider, match_id, entity_id, observed_at_utc,
                    status, payload_json, payload_sha256)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (stream, provider, match_id, entity_id, observed_at,
                 status, payload_json, digest),
            )
            return {"id": cursor.lastrowid, "payload_sha256": digest}

    def checkpoint(self):
        """Flush WAL pages into the main database before artifact transfer."""
        with self._connect() as connection:
            result = connection.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()
        if result and result[0] != 0:
            raise RuntimeError("SQLite WAL checkpoint remained busy")
        return {"busy": result[0], "log_frames": result[1], "checkpointed_frames": result[2]}

    def records(self, stream=None, match_id=None):
        if stream is not None and stream not in self.ALLOWED_STREAMS:
            raise ValueError("invalid stream")
        clauses, values = [], []
        if stream:
            clauses.append("stream = ?")
            values.append(stream)
        if match_id:
            clauses.append("match_id = ?")
            values.append(match_id)
        query = "SELECT * FROM observations"
        if clauses:
            query += " WHERE " + " AND ".join(clauses)
        query += " ORDER BY id"
        with self._connect() as connection:
            rows = connection.execute(query, values).fetchall()
        return [dict(row) | {"payload": json.loads(row["payload_json"])} for row in rows]

    def current_events(self, match_id=None):
        clauses = ["stream = 'events'", "entity_id IS NOT NULL"]
        values = []
        if match_id:
            clauses.append("match_id = ?")
            values.append(match_id)
        query = (
            "SELECT * FROM (SELECT *, ROW_NUMBER() OVER "
            "(PARTITION BY provider, match_id, entity_id ORDER BY id DESC) AS revision_rank "
            "FROM observations WHERE " + " AND ".join(clauses) +
            ") WHERE revision_rank = 1 AND COALESCE(status, 'active') != 'retracted' "
            "ORDER BY id"
        )
        with self._connect() as connection:
            rows = connection.execute(query, values).fetchall()
        return [json.loads(row["payload_json"]) for row in rows]


class JsonlStore:
    """Legacy append-only JSONL persistence; retained for compatibility."""

    def __init__(self, directory):
        self.directory = Path(directory)
        self.directory.mkdir(parents=True, exist_ok=True)

    def append(self, stream, record):
        if stream not in {"snapshots", "events"}:
            raise ValueError("stream must be snapshots or events")
        path = self.directory / f"{stream}.jsonl"
        with path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n")
        return path
