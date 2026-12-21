import tempfile, unittest
from trader_no_live.providers import FiveDollarFootballProvider, ProviderError, JsonlStore
class ProviderAdapterTests(unittest.TestCase):
 def setUp(self): self.p=FiveDollarFootballProvider(api_key="unit-test-key")
 def raw(self):
  return {"id":123,"status":"in_play","status_code":"2H","teams":{"home":{"id":1,"name":"Home"},"away":{"id":2,"name":"Away"}},
   "goals":{"home":1,"away":0},"corners":{"home":6,"away":2},
   "odds":{"1x2":{"opening":{"home":1.8,"draw":3.5,"away":4.2},"inplay":{"home":1.4}}},
   "statistics":{"first_half":{"attacks":{"home":30,"away":20}}}}
 def test_snapshot(self):
  s=self.p.normalize_snapshot(self.raw())
  self.assertEqual((s.home_name,s.away_name),("Home","Away")); self.assertEqual((s.home_goals,s.away_goals),(1,0))
  self.assertEqual((s.home_corners,s.away_corners),(6,2)); self.assertEqual(s.prematch_home_1x2,1.8); self.assertEqual(s.period,"second_half")
 def test_event_precision_is_not_invented(self):
  e=self.p.normalize_events("123",[{"type":"corner","minute":79,"team":"home","count":1}])[0]
  self.assertEqual(e.clock_minute,79); self.assertIsNone(e.clock_second); self.assertIsNone(e.event_timestamp_utc); self.assertEqual(e.time_precision,"minute_only")
 def test_period_marker(self):
  e=self.p.normalize_events("123",[{"type":"period_score","period":"second_half"},{"type":"corner","minute":78,"team":"away"}])[0]
  self.assertEqual(e.period,"second_half")
 def test_jsonl(self):
  with tempfile.TemporaryDirectory() as d:
   p=JsonlStore(d).append("events",{"match_id":"123"}); self.assertEqual(len(p.read_text().splitlines()),1)
 def test_missing_key(self):
  with self.assertRaises(ProviderError): FiveDollarFootballProvider(api_key="")

 def test_window_fixtures_fetches_all_pages_and_deduplicates_ids(self):
  responses = [
   {"data":[{"id":1},{"id":2}],"pagination":{"has_more":True}},
   {"data":[{"id":2},{"id":3}],"pagination":{"has_more":False}},
  ]
  calls = []
  def fake_get(path, params):
   calls.append((path, params.copy()))
   return responses.pop(0)
  self.p._get = fake_get
  fixtures = self.p.list_window_fixtures(status="all", per_page=2, max_pages=3)
  self.assertEqual([x["id"] for x in fixtures], [1, 2, 3])
  self.assertEqual([x[1]["page"] for x in calls], ["1", "2"])
  self.assertEqual(calls[0][1]["include"], "events,stats")

 def test_window_fixtures_refuses_silent_truncation(self):
  self.p._get = lambda path, params: {"data":[{"id":params["page"]}],
                                      "pagination":{"has_more":True}}
  with self.assertRaisesRegex(ProviderError, "incomplete"):
   self.p.list_window_fixtures(max_pages=2)

 def test_window_fixtures_validates_bounds(self):
  with self.assertRaises(ValueError):
   self.p.list_window_fixtures(per_page=51)
  with self.assertRaises(ValueError):
   self.p.list_window_fixtures(start_time=200, end_time=100)

 def test_live_list_refuses_silent_truncation(self):
  self.p._get = lambda path, params: {"data":[{"id":params["page"]}],
                                      "pagination":{"has_more":True}}
  with self.assertRaisesRegex(ProviderError, "incomplete"):
   self.p.list_live_matches(max_pages=2)

 def test_live_list_paginates_until_complete(self):
  responses = [
   {"data":[{"id":1}],"pagination":{"has_more":True}},
   {"data":[{"id":2}],"pagination":{"has_more":False}},
  ]
  self.p._get = lambda path, params: responses.pop(0)
  self.assertEqual([x["id"] for x in self.p.list_live_matches(max_pages=2)], [1, 2])

 def test_event_period_is_not_guessed_from_minute_alone(self):
  events = self.p.normalize_events("123", [{"type":"corner","minute":48,"team":"home"}])
  self.assertIsNone(events[0].period)

 def test_event_period_uses_explicit_period_marker(self):
  events = self.p.normalize_events("123", [
   {"type":"period_score","period":"first_half"},
   {"type":"corner","minute":45,"team":"home"}
  ])
  self.assertEqual(events[0].period, "first_half")

if __name__=="__main__": unittest.main()
