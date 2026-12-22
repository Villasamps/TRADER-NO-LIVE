import tempfile
import unittest
from pathlib import Path
from trader_no_live.providers import EventLedger, evaluate_window, evaluate_match_clock_window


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


    def test_missing_event_ids_are_excluded_individually_not_collapsed(self):
        events = [
            {"provider": "test", "event_type": "corner", "event_timestamp_utc": "2026-12-20T12:31:00Z"},
            {"provider": "test", "event_type": "corner", "event_timestamp_utc": "2026-12-20T12:32:00Z"},
        ]
        result = evaluate_window(events, "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 0)
        self.assertEqual(len(result["excluded_events"]), 2)
        self.assertTrue(all(x["reason"] == "missing_or_invalid_event_identity" for x in result["excluded_events"]))

    def test_empty_event_ids_are_excluded(self):
        result = evaluate_window([self.event("", "corner", "2026-12-20T12:31:00Z")],
                                 "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 0)
        self.assertEqual(result["excluded_events"][0]["reason"], "missing_or_invalid_event_identity")

    def test_ledger_rejects_missing_stable_identity(self):
        with tempfile.TemporaryDirectory() as directory:
            ledger = EventLedger(Path(directory) / "ledger.jsonl")
            for provider, event_id in [("test", None), ("test", ""), ("", "e1"), (None, "e1")]:
                with self.assertRaises(ValueError):
                    ledger.append_revision(provider, event_id, {"event_type": "corner"})

    def test_non_string_timestamp_is_excluded_without_crashing(self):
        result = evaluate_window([self.event("e1", "corner", 1766233860)],
                                 "2026-12-20T12:30:00Z", "2026-12-20T12:45:00Z")
        self.assertEqual(result["corners_after_snapshot"], 0)
        self.assertEqual(result["excluded_events"][0]["reason"], "missing_or_invalid_event_timestamp")


    def test_match_clock_window_uses_strict_boundaries_and_counts_c_directly(self):
        events = [
            {"provider": "test", "provider_event_id": "at", "event_type": "corner", "match_clock_seconds": 1800},
            {"provider": "test", "provider_event_id": "c1", "event_type": "corner", "match_clock_seconds": 1801},
            {"provider": "test", "provider_event_id": "c2", "event_type": "corner", "match_clock_seconds": 1810},
            {"provider": "test", "provider_event_id": "g1", "event_type": "goal", "match_clock_seconds": 2700},
            {"provider": "test", "provider_event_id": "late", "event_type": "goal", "match_clock_seconds": 2701},
        ]
        result = evaluate_match_clock_window(events, 1800, 2700)
        self.assertEqual(result["corners_after_snapshot"], 2)
        self.assertEqual(result["goals_after_snapshot"], 1)
        self.assertTrue(result["outcome_A_2plus_corners"])
        self.assertTrue(result["outcome_B_1plus_goal"])
        self.assertTrue(result["outcome_C_both"])
        self.assertEqual(len(result["included_event_ids"]), 3)

    def test_match_clock_window_excludes_missing_clock_and_duplicate_identity(self):
        event = {"provider": "test", "provider_event_id": "c1", "event_type": "corner", "match_clock_seconds": 1810}
        result = evaluate_match_clock_window([
            event, event,
            {"provider": "test", "provider_event_id": "missing", "event_type": "goal", "match_clock_seconds": None},
        ], 1800, 2700)
        self.assertEqual(result["corners_after_snapshot"], 1)
        self.assertEqual(result["goals_after_snapshot"], 0)
        self.assertEqual(result["excluded_events"][0]["reason"], "duplicate_in_input")
        self.assertEqual(result["excluded_events"][1]["reason"], "missing_or_invalid_match_clock")

    def test_match_clock_window_rejects_invalid_bounds(self):
        for start, end in [(1800, 1800), (1800, 1799), (True, 2700), (1800, 2700.0)]:
            with self.assertRaises(ValueError):
                evaluate_match_clock_window([], start, end)


    def test_match_clock_window_excludes_cancelled_and_pending_provider_events(self):
        events = [
            {"provider": "statscore", "provider_event_id": "confirmed", "event_type": "goal",
             "match_clock_seconds": 4800, "confirmation": "confirmed"},
            {"provider": "statscore", "provider_event_id": "pending", "event_type": "goal",
             "match_clock_seconds": 4801, "confirmation": "tbd"},
            {"provider": "statscore", "provider_event_id": "cancelled", "event_type": "goal",
             "match_clock_seconds": 4802, "confirmation": "cancelled"},
        ]
        result = evaluate_match_clock_window(events, 4680, 5400)
        self.assertEqual(result["goals_after_snapshot"], 1)
        self.assertEqual(result["excluded_events"][0]["reason"], "provider_confirmation_pending")
        self.assertEqual(result["excluded_events"][1]["reason"], "provider_marked_cancelled")


if __name__ == "__main__":
    unittest.main()
