import tempfile, unittest
from trader_no_live.providers import FiveDollarFootballProvider, ProviderError, JsonlStore, normalize_statscore_important_incident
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
  e=self.p.normalize_events("123",[{"type":"corner","minute":78,"team":"away"},{"type":"period_score","period":"second_half"}])[0]
  self.assertEqual(e.period,"second_half")
 def test_jsonl(self):
  with tempfile.TemporaryDirectory() as d:
   store=JsonlStore(d)
   p=store.append("events",{"match_id":"123"})
   store.append("events",{"match_id":"456"})
   content=p.read_text()
   self.assertTrue(content.endswith("\n"))
   self.assertEqual(len(content.splitlines()),2)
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
   {"type":"corner","minute":45,"team":"home"},
   {"type":"period_score","period":"first_half"}
  ])
  self.assertEqual(events[0].period, "first_half")

 def test_half_time_marker_separates_halves_in_observed_live_order(self):
  # Goal/corner order observed in run 50872803173 (Athletic Club x Real Betis).
  events = self.p.normalize_events("2370053563", [
   {"type":"goal","team":"away","minute":10,"count":1},
   {"type":"corner","team":"home","minute":45,"count":4},
   {"type":"period_score","period":"first_half","minute":None,"team":None},
   {"type":"goal","team":"home","minute":49,"count":2},
   {"type":"corner","team":"away","minute":90,"count":8},
  ])
  self.assertEqual([e.period for e in events], ["first_half","first_half","second_half","second_half"])
  self.assertEqual({e.time_precision for e in events}, {"minute_only"})

 def test_live_status_code_minute_resolves_period_only_from_marker(self):
  marker = {"type":"period_score","period":"first_half"}
  def snap(code, events):
   s = self.p.normalize_snapshot({**self.raw(), "status_code":code, "events":events}); return s.minute, s.period
  self.assertEqual(snap("04", []), (4, "first_half"))
  self.assertEqual(snap("47", []), (47, "first_half"))
  self.assertEqual(snap("47", [marker]), (47, "second_half"))
  self.assertEqual(snap("half", [marker]), (None, "halftime"))
  self.assertEqual(snap("0", []), (0, None))
  self.assertEqual(snap("47", None), (47, None))


 def test_statscore_important_incident_normalizes_match_clock_and_stable_id(self):
  raw = {"id":"5-337932808","incident_id":408,"incident_name":"Corner",
         "participant_id":4053,"participant_name":"Home","event_status_id":34,
         "minute":78,"second":12,"ut":1785513708,
         "occurred_at":"2026-12-22T18:00:00Z","confirmation":"confirmed"}
  row = normalize_statscore_important_incident("match-1", raw, "2026-12-22T18:00:01Z")
  self.assertEqual(row["provider_event_id"], "5-337932808")
  self.assertEqual(row["event_type"], "corner")
  self.assertEqual(row["period"], "second_half")
  self.assertEqual(row["match_clock_seconds"], 4692)
  self.assertIsNone(row["event_timestamp_utc"])
  self.assertEqual(row["received_at_utc"], "2026-12-22T18:00:01Z")

 def test_statscore_goal_maps_to_goal_and_unknown_incident_is_ignored(self):
  goal = normalize_statscore_important_incident("m", {"id":"g1","incident_id":413,"minute":82,"second":1,"event_status_id":34})
  self.assertEqual(goal["event_type"], "goal")
  self.assertIsNone(normalize_statscore_important_incident("m", {"id":"x","incident_id":419,"minute":82,"second":1}))

 def test_statscore_rejects_missing_identity_or_imprecise_clock(self):
  with self.assertRaises(ValueError):
   normalize_statscore_important_incident("m", {"incident_id":408,"minute":78,"second":0})
  with self.assertRaises(ValueError):
   normalize_statscore_important_incident("m", {"id":"x","incident_id":408,"minute":78})


 def test_statscore_rejects_missing_or_unknown_period(self):
  for phase in [None, 99]:
   with self.assertRaises(ValueError):
    normalize_statscore_important_incident("m", {"id":"c1","incident_id":408,"minute":78,"second":1,"event_status_id":phase})

if __name__=="__main__": unittest.main()
