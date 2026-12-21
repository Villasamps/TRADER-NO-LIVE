import unittest
from trader_no_live.engine import MatchState, identify_favorite, analyze

class EngineTests(unittest.TestCase):
 def base(self, **kw):
  d=dict(match_id='T1',minute=78,home='Time A',away='Time B',home_odds_1x2=1.65,away_odds_1x2=5.2,
   home_table_rank=2,away_table_rank=15,home_goals=0,away_goals=1,home_corners=7,away_corners=2,
   home_dangerous_attacks_recent=18,away_dangerous_attacks_recent=3,home_shots_recent=5,away_shots_recent=1,
   home_sot_recent=2,away_sot_recent=0,home_corners_recent=3,away_corners_recent=0)
  d.update(kw); return MatchState(**d)
 def test_favorite_from_odds(self): self.assertEqual(identify_favorite(self.base())['favorite_side'],'home')
 def test_market_table_divergence(self):
  x=identify_favorite(self.base(home_odds_1x2=4.2,away_odds_1x2=1.8,home_table_rank=2,away_table_rank=15))
  self.assertTrue(x['market_table_divergence'])
 def test_favorite_losing(self): self.assertTrue(analyze(self.base())['score']['favorite_losing'])
 def test_no_auto_entry(self): self.assertFalse(analyze(self.base())['entry_authorized'])
 def test_missing_odds(self): self.assertEqual(identify_favorite(self.base(home_odds_1x2=None,away_odds_1x2=None))['favorite_side'],None)
if __name__=='__main__': unittest.main()