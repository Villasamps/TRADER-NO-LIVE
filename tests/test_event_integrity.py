import tempfile
import unittest
from pathlib import Path
from trader_no_live.providers import EventLedger, evaluate_window


class EventIntegrityTests(unittest.TestCase):
    def event(self, event_id, kind, timestamp):
        return {"provider": "test", "provider_event_id": event_id,
                "event_type": kind, "event_timestamp_utc": timestamp}

    def test_strict_snapshot_boundary_and_window_end(self):
        events = [self.event("at", "corner", "2026-12-20T12:30:00Z"),
                  self.event("after", "corner", "2026-12-20T12:30:01Z"),
                  self.event("end", "goal", "2026-12-20T12:45:00Z"),
                  self.event("late", "goal", "2026-12-20T12:45:01Z")]
        result = evaluate_window(events, "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 1)
        self.assertEqual(result["goals_after_snapshot"], 1)
        self.assertFalse(result["outcome_A_2plus_corners"])
        self.assertTrue(result["outcome_B_1plus_goal"])

    def test_missing_minute_only_timestamp_is_excluded(self):
        result = evaluate_window([self.event("m", "corner", None)],
                                 "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 0)
        self.assertEqual(result["excluded_events"][0]["reason"], "missing_or_invalid_event_timestamp")

    def test_duplicate_event_id_counted_once(self):
        event = self.event("c1", "corner", "2026-12-20T12:31:00Z")
        result = evaluate_window([event, event], "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 1)

    def test_retraction_supersedes_active_event(self):
        with tempfile.TemporaryDirectory() as directory:
            ledger = EventLedger(Path(directory) / "ledger.jsonl")
            payload = self.event("e1", "corner", "2026-12-20T12:31:00Z")
            ledger.append_revision("test", "e1", payload, "active")
            ledger.append_revision("test", "e1", payload, "retracted")
            self.assertEqual(ledger.current_events(), [])

    def test_invalid_or_naive_timestamps_rejected(self):
        for timestamp in ["bad", "2026-12-20T12:30:00"]:
            with self.assertRaises(ValueError):
                evaluate_window([], timestamp, "2026-12-20T12:45:00Z")


if __name__ == "__main__":
    unittest.main()
