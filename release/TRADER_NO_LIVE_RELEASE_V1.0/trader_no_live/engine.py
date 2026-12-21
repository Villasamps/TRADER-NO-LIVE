"""Motor inicial TRADER NO LIVE. Regras transparentes; não é modelo probabilístico calibrado."""
from dataclasses import dataclass, asdict
from typing import Optional, List, Dict, Any

@dataclass
class MatchState:
    match_id: str
    minute: int
    home: str
    away: str
    home_odds_1x2: Optional[float]
    away_odds_1x2: Optional[float]
    home_table_rank: Optional[int]
    away_table_rank: Optional[int]
    home_goals: int
    away_goals: int
    home_corners: int
    away_corners: int
    home_dangerous_attacks_recent: Optional[int] = None
    away_dangerous_attacks_recent: Optional[int] = None
    home_shots_recent: Optional[int] = None
    away_shots_recent: Optional[int] = None
    home_sot_recent: Optional[int] = None
    away_sot_recent: Optional[int] = None
    home_corners_recent: Optional[int] = None
    away_corners_recent: Optional[int] = None
    home_red_cards: int = 0
    away_red_cards: int = 0
    notes: str = ""


def identify_favorite(m: MatchState) -> Dict[str, Any]:
    h, a = m.home_odds_1x2, m.away_odds_1x2
    if h and a and h > 1 and a > 1 and h != a:
        side = 'home' if h < a else 'away'
        odds_team = m.home if side == 'home' else m.away
        table_side = None
        if m.home_table_rank and m.away_table_rank and m.home_table_rank != m.away_table_rank:
            table_side = 'home' if m.home_table_rank < m.away_table_rank else 'away'
        divergence = table_side is not None and table_side != side
        return {'favorite_side': side, 'favorite': odds_team, 'favorite_source':'lowest_prematch_1x2_odds',
                'table_side':table_side, 'market_table_divergence':divergence}
    return {'favorite_side':None,'favorite':None,'favorite_source':'unavailable_or_tied_odds',
            'table_side':None,'market_table_divergence':False}


def analyze(m: MatchState) -> Dict[str, Any]:
    fav = identify_favorite(m)
    if m.minute < 0 or m.minute > 130:
        raise ValueError('minute fora do intervalo plausível')
    window = 30 if m.minute <= 45 else 78 if m.minute >= 60 else None
    if window is None:
        stage = 'fora_dos_marcos_operacionais'
    elif m.minute < window:
        stage = 'antes_do_marco'
    else:
        stage = 'janela_de_observacao'
    if fav['favorite_side']:
        fs = fav['favorite_side']; os = 'away' if fs == 'home' else 'home'
        fg = m.home_goals if fs == 'home' else m.away_goals
        og = m.away_goals if fs == 'home' else m.home_goals
        score_state = 'perdendo' if fg < og else 'vencendo' if fg > og else 'empatando'
        behind_favorite = score_state == 'perdendo'
        opp_side = os
    else:
        score_state = 'indefinido'; behind_favorite = False; opp_side = None
    # A pressão é medida com eventos recentes informados pelo operador; totais acumulados não substituem recorte recente.
    pressure = {}
    for side, team in [('home',m.home),('away',m.away)]:
        da = getattr(m, f'{side}_dangerous_attacks_recent')
        shots = getattr(m, f'{side}_shots_recent')
        sot = getattr(m, f'{side}_sot_recent')
        corners = getattr(m, f'{side}_corners_recent')
        components = [x for x in [da,shots,sot,corners] if x is not None]
        pressure[side] = {'team':team,'dangerous_attacks_recent':da,'shots_recent':shots,'shots_on_target_recent':sot,
                          'corners_recent':corners,'data_completeness':len(components)/4,
                          'pressure_evidence_count':sum(1 for x in [da,shots,corners] if x is not None and x>0)}
    fav_pressure = pressure.get(fav['favorite_side']) if fav['favorite_side'] else None
    opponent_pressure = pressure.get(opp_side) if opp_side else None
    if fav_pressure and fav_pressure['data_completeness'] < .5:
        pressure_status = 'dados_insuficientes'
    elif fav_pressure and fav_pressure['pressure_evidence_count'] >= 2:
        pressure_status = 'sinais_de_pressao'
    elif fav_pressure:
        pressure_status = 'pressao_nao_confirmada'
    else:
        pressure_status = 'favorito_indefinido'
    if m.minute < 30:
        target = 'marco_30'
    elif m.minute < 78:
        target = 'marco_78'
    else:
        target = 'janela_78_90+'
    return {
      'match_id':m.match_id,'minute':m.minute,'home':m.home,'away':m.away,
      'favorite':fav,'score':{'home':m.home_goals,'away':m.away_goals,'favorite_state':score_state,
                              'favorite_losing':behind_favorite},
      'stage':stage,'next_operational_window':target,'pressure':pressure,
      'favorite_pressure_status':pressure_status,
      'red_cards':{'home':m.home_red_cards,'away':m.away_red_cards},
      'operational_decision':'OBSERVAR' if fav['favorite_side'] else 'SEM_CLASSIFICACAO',
      'entry_authorized':False,
      'reason':'Motor v1.0 não autoriza entrada automática. Exige confirmação de contexto, dados recentes, mercado, preço e liquidez.',
      'data_quality':'partial' if any(v['data_completeness']<1 for v in pressure.values()) else 'complete_for_pressure_fields',
      'notes':m.notes
    }


def analyze_dict(payload: Dict[str, Any]) -> Dict[str, Any]:
    return analyze(MatchState(**payload))