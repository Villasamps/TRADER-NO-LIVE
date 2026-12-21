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
if __name__=="__main__": unittest.main()
