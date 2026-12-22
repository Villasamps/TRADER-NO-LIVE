import json
import os
import tempfile
import unittest
from argparse import Namespace
from pathlib import Path
from unittest import mock
from scripts.observe_live import (canonical_hash, event_identity, observe,
                                  persist_poll, restore_previous_events, run)
from trader_no_live.providers import ProviderError
from trader_no_live.providers.storage import SQLiteStore


class LiveObserverTests(unittest.TestCase):
    def test_identical_repeated_event_is_not_new_revision(self):
        fixture = {"id": 7, "status": "in_play", "status_code": "30",
                   "league": {"name": "League A"},
                   "events": [{"type": "corner", "minute": 20, "team": "home", "count": 1}]}
        first = observe([fixture], "2026-12-20T10:00:00+00:00", {})
        second = observe([fixture], "2026-12-20T10:05:00+00:00", first[3])
        self.assertEqual(first[1][0]["observation"], "first_seen")
        self.assertEqual(second[1][0]["observation"], "unchanged_repeat")
        self.assertEqual(second[2], [])

    def test_changed_payload_same_heuristic_key_is_a_revision(self):
        a = {"id": "provider-e1", "type": "goal", "minute": 20, "team": "home", "count": 1}
        b = {"id": "provider-e1", "type": "goal", "minute": 21, "team": "home", "count": 1}
        key_a, key_b = event_identity("7", a), event_identity("7", b)
        self.assertEqual(key_a, key_b)
        fixture_a = {"id": 7, "events": [a]}
        fixture_b = {"id": 7, "events": [b]}
        first = observe([fixture_a], "2026-12-20T10:00:00+00:00", {})
        second = observe([fixture_b], "2026-12-20T10:05:00+00:00", first[3])
        self.assertEqual(second[1][0]["observation"], "payload_changed_same_heuristic_identity")
        self.assertEqual(second[2][0]["change"], "payload_changed_same_heuristic_identity")

    def test_disappearance_is_not_claimed_as_provider_retraction(self):
        fixture = {"id": 7, "events": [{"type": "corner", "minute": 20, "team": "home", "count": 1}]}
        first = observe([fixture], "2026-12-20T10:00:00+00:00", {})
        second = observe([{"id": 7, "events": []}], "2026-12-20T10:05:00+00:00", first[3])
        self.assertEqual(second[2][0]["change"], "not_seen_in_this_complete_poll")
        self.assertFalse(second[2][0]["provider_retraction_confirmed"])

    def test_snapshot_and_event_time_are_not_invented(self):
        fixture = {"id": 7, "status_code": "78", "events": [{"type": "corner", "minute": 78, "team": "away"}]}
        snapshots, events, _, _ = observe([fixture], "2026-12-20T10:00:00+00:00", {})
        self.assertEqual(snapshots[0]["clock_precision"], "provider_status_code_only")
        self.assertIsNone(snapshots[0]["clock_seconds"])
        self.assertEqual(events[0]["time_precision"], "minute_only")
        self.assertIsNone(events[0]["event_timestamp_utc"])

    def test_distinct_events_without_provider_ids_are_not_conflated(self):
        a = {"type": "corner", "minute": 20, "team": "home"}
        b = {"type": "corner", "minute": 21, "team": "home"}
        self.assertNotEqual(event_identity("7", a), event_identity("7", b))


    def test_sqlite_persistence_restores_observer_state_after_restart(self):
        fixture = {"id": 7, "events": [
            {"id": "provider-event-1", "type": "corner", "minute": 31, "team": "home"}
        ]}
        with tempfile.TemporaryDirectory() as directory:
            store_path = Path(directory) / "observer.sqlite3"
            store = SQLiteStore(store_path)
            snapshots, events, _, current = observe(
                [fixture], "2026-12-22T12:00:00+00:00", {}
            )
            persisted = persist_poll(store, snapshots, events)
            self.assertEqual(persisted["snapshots"], 1)
            self.assertEqual(persisted["events"], 1)
            self.assertEqual(persisted["events_without_stable_id"], 0)

            # Simulate a new process by reopening the same database.
            restarted_store = SQLiteStore(store_path)
            restored = restore_previous_events(restarted_store)
            self.assertEqual(set(restored), set(current))
            _, second_events, second_changes, _ = observe(
                [fixture], "2026-12-22T12:05:00+00:00", restored
            )
            self.assertEqual(second_events[0]["observation"], "unchanged_repeat")
            self.assertEqual(second_changes, [])

    def test_sqlite_does_not_promote_heuristic_event_key_to_stable_id(self):
        fixture = {"id": 8, "events": [
            {"type": "corner", "minute": 32, "team": "away"}
        ]}
        with tempfile.TemporaryDirectory() as directory:
            store = SQLiteStore(Path(directory) / "observer.sqlite3")
            snapshots, events, _, _ = observe(
                [fixture], "2026-12-22T12:00:00+00:00", {}
            )
            result = persist_poll(store, snapshots, events)
            self.assertEqual(result["snapshots"], 1)
            self.assertEqual(result["events"], 0)
            self.assertEqual(result["events_without_stable_id"], 1)
            self.assertEqual(store.records("events"), [])

    def test_provider_errors_do_not_duplicate_request_history(self):
        class FlakyProvider:
            def __init__(self, timeout):
                self.request_history, self.calls = [], 0

            def list_live_matches(self, max_pages):
                self.calls += 1
                self.request_history.append({"call": self.calls})
                if self.calls < 3:
                    raise ProviderError("Provider HTTP 500")
                return []

        with tempfile.TemporaryDirectory() as directory, \
                mock.patch("scripts.observe_live.FiveDollarFootballProvider", FlakyProvider), \
                mock.patch("scripts.observe_live.time.sleep"), \
                mock.patch.dict(os.environ, {"TRADER_NO_LIVE_5DOLLAR_API_KEY": "unit-test-key"}):
            run(Namespace(out=directory, sqlite_db=None, cycles=3, interval=1, max_pages=1))
            summary = json.loads((Path(directory) / "summary.json").read_text(encoding="utf-8"))
        self.assertEqual([r["call"] for r in summary["request_history"]], [1, 2, 3])


if __name__ == "__main__":
    unittest.main()
