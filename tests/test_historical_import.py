import unittest
from trader_no_live.providers.historical_import import normalize_event, normalize_match_events, deduplicate
RECEIVED="2026-12-21T10:00:00+00:00"
class HistoricalImportTests(unittest.TestCase):
    def test_cornerflick_sample_goal_45_plus_4(self):
        row=normalize_event("cornerflick",{"id":"cornerflick:match:arsenal-vs-manchester-united-premier-league-2026-12-20"},{"id":"45-4-penalty-bruno-fernandes","minute":45,"extra":4,"clock":"45+4'","type":"penalty","team_side":"away"},RECEIVED)
        self.assertEqual(row["event_type"],"goal"); self.assertEqual(row["added_time_minute"],4)
        self.assertIsNone(row["event_timestamp_utc"]); self.assertEqual(row["import_status"],"staging_only")
    def test_aggregate_corner_count_is_not_an_event(self):
        rows=normalize_match_events("cornerflick",{"id":"m"},[{"type":"goal","minute":7,"id":"g1"},{"type":"statistics","label":"Corners","home":4,"away":6}],RECEIVED)
        self.assertEqual(len(rows),1)
    def test_statsbomb_corner_and_period_clock(self):
        row=normalize_event("statsbomb",{"id":"sb1"},{"id":"e1","period":1,"timestamp":"00:32:11.230","minute":32,"second":11,"type":{"name":"Pass"},"pass":{"type":{"name":"Corner"}}},RECEIVED)
        self.assertEqual(row["event_type"],"corner"); self.assertEqual(row["time_precision"],"period_relative_timestamp"); self.assertIsNone(row["event_timestamp_utc"])
    def test_statsbomb_goal_shot_outcome(self):
        row=normalize_event("statsbomb",{"id":"sb2"},{"id":"e2","period":2,"timestamp":"00:03:01.100","minute":48,"second":1,"type":{"name":"Shot"},"shot":{"outcome":{"name":"Goal"}}},RECEIVED)
        self.assertEqual(row["event_type"],"goal")
    def test_wyscout_period_seconds(self):
        row=normalize_event("wyscout",{"wyId":99},{"id":10,"matchPeriod":"2H","eventSec":125.5,"eventName":"Free Kick","subEventName":"Corner"},RECEIVED)
        self.assertEqual(row["event_type"],"corner"); self.assertEqual(row["clock_minute"],2); self.assertIsNone(row["event_timestamp_utc"])
    def test_goalapi_added_time(self):
        row=normalize_event("goalapi",{"id":"ga1"},{"seq":4,"kind_name":"corner","minute":45,"injury_time":2,"period":1,"side":"home"},RECEIVED)
        self.assertEqual(row["added_time_minute"],2)
    def test_dedup_by_source_identity(self):
        row=normalize_event("goalapi",{"id":"m"},{"id":1,"kind_name":"corner","minute":3},RECEIVED)
        self.assertEqual(len(deduplicate([row,row])),1)
    def test_unknown_aggregate_ignored(self):
        self.assertIsNone(normalize_event("cornerflick",{"id":"m"},{"type":"statistics","label":"Corners","home":4,"away":6},RECEIVED))
if __name__=="__main__": unittest.main()
