import sqlite3
import tempfile
import unittest
from pathlib import Path

from trader_no_live.providers.storage import SQLiteStore


class SQLiteStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.store = SQLiteStore(Path(self.temp.name) / "observations.sqlite3")

    def tearDown(self):
        self.temp.cleanup()

    def event(self, status="active", minute=31):
        return {
            "provider": "demo",
            "match_id": "match-1",
            "provider_event_id": "event-1",
            "received_at_utc": "2026-12-22T12:00:00Z",
            "event_type": "corner",
            "minute": minute,
            "status": status,
        }

    def test_snapshot_append_and_hash(self):
        record = {
            "provider": "demo", "match_id": "match-1",
            "observed_at_utc": "2026-12-22T12:00:00Z",
            "home_goals": 0, "away_goals": 0,
        }
        result = self.store.append("snapshots", record)
        rows = self.store.records("snapshots", "match-1")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["payload"], record)
        self.assertEqual(len(result["payload_sha256"]), 64)

    def test_event_revisions_are_retained_and_latest_retraction_applies(self):
        first = self.store.append("events", self.event())
        second = self.store.append("events", self.event(status="retracted", minute=32))
        self.assertNotEqual(first["id"], second["id"])
        self.assertEqual(len(self.store.records("events")), 2)
        self.assertEqual(self.store.current_events("match-1"), [])

    def test_latest_active_revision_is_current(self):
        self.store.append("events", self.event(minute=31))
        self.store.append("events", self.event(minute=33))
        current = self.store.current_events("match-1")
        self.assertEqual(len(current), 1)
        self.assertEqual(current[0]["minute"], 33)

    def test_event_requires_stable_identity_and_all_records_need_provenance(self):
        with self.assertRaises(ValueError):
            self.store.append("events", {**self.event(), "provider_event_id": ""})
        with self.assertRaises(ValueError):
            self.store.append("snapshots", {"provider": "demo", "match_id": "m"})

    def test_records_cannot_be_updated_or_deleted(self):
        self.store.append("snapshots", {
            "provider": "demo", "match_id": "match-1",
            "observed_at_utc": "2026-12-22T12:00:00Z",
        })
        connection = sqlite3.connect(self.store.path)
        try:
            with self.assertRaises(sqlite3.IntegrityError):
                connection.execute("UPDATE observations SET status='changed' WHERE id=1")
            with self.assertRaises(sqlite3.IntegrityError):
                connection.execute("DELETE FROM observations WHERE id=1")
        finally:
            connection.close()

    def test_checkpoint_flushes_database_for_artifact_copy(self):
        record = {
            "provider": "demo", "match_id": "match-1",
            "observed_at_utc": "2026-12-22T12:00:00Z",
        }
        self.store.append("snapshots", record)
        result = self.store.checkpoint()
        self.assertEqual(result["busy"], 0)
        reopened = SQLiteStore(self.store.path)
        self.assertEqual(len(reopened.records("snapshots")), 1)

    def test_invalid_stream_and_non_json_values_rejected(self):
        with self.assertRaises(ValueError):
            self.store.append("other", {})
        bad = {**self.event(), "unexpected": float("nan")}
        with self.assertRaises(ValueError):
            self.store.append("events", bad)


if __name__ == "__main__":
    unittest.main()
