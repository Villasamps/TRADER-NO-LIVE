import unittest
from scripts.observe_live import canonical_hash, event_identity, observe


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

if __name__ == "__main__":
    unittest.main()
