/* Lista de partidas: leitura da extração, conferência humana e persistência local.
 * Lógica pura, sem DOM e sem rede. Nada aqui inicia monitoramento.
 * Campos ausentes permanecem null; data e horário são mantidos como texto exibido. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TNLMatchList = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const STORAGE_KEY = 'tnl_match_list_v1';
  const FIELDS = ['competition', 'home_team', 'away_team', 'date', 'time'];
  const EMPTY_WORDS = new Set(['null', 'undefined', 'none', 'n/a']);

  function clean(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const text = String(value).replace(/\s+/g, ' ').trim().slice(0, 160);
    return !text || EMPTY_WORDS.has(text.toLowerCase()) ? null : text;
  }

  function pickFields(raw) {
    const out = {};
    FIELDS.forEach(field => { out[field] = clean(raw ? raw[field] : null); });
    return out;
  }

  function fold(value) {
    return (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  const exactKey = game => FIELDS.map(field => fold(game[field])).join('|');
  const matchKey = game => ['home_team', 'away_team', 'date'].map(field => fold(game[field])).join('|');

  /* Recupera os objetos completos do array "games" quando a resposta foi cortada. */
  function salvageGames(text) {
    const label = text.search(/"games"\s*:\s*\[/);
    const start = label >= 0 ? text.indexOf('[', label) : text.indexOf('[');
    if (start < 0) return [];
    const games = [];
    let depth = 0, open = -1, inString = false, escaped = false;
    for (let i = start + 1; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
      } else if (ch === '"') inString = true;
      else if (ch === '{') { if (depth++ === 0) open = i; }
      else if (ch === '}') {
        if (--depth === 0) { try { games.push(JSON.parse(text.slice(open, i + 1))); } catch (e) { /* objeto ilegível */ } }
      } else if (ch === ']' && depth === 0) break;
    }
    return games;
  }

  function describe(value) {
    if (value === null || value === undefined) return '';
    if (Array.isArray(value)) return value.map(describe).filter(Boolean).join('; ');
    return typeof value === 'object' ? JSON.stringify(value) : String(value).trim();
  }

  /* complete=false significa que a resposta pode ter partidas faltando. */
  function parseExtraction(text) {
    const source = String(text || '').trim();
    let data = null;
    const first = source.search(/[[{]/);
    const last = Math.max(source.lastIndexOf('}'), source.lastIndexOf(']'));
    if (first >= 0 && last > first) {
      try { data = JSON.parse(source.slice(first, last + 1)); } catch (e) { data = null; }
    }
    const complete = Array.isArray(data) || Boolean(data && Array.isArray(data.games));
    const rows = Array.isArray(data) ? data : complete ? data.games : salvageGames(source);
    const seen = new Set();
    const games = [];
    let discarded = 0;
    rows.forEach(row => {
      const game = pickFields(row);
      if (!game.home_team && !game.away_team) { discarded++; return; }
      const key = exactKey(game);
      if (seen.has(key)) return;
      seen.add(key);
      games.push(game);
    });
    return {
      games, complete, discarded,
      unclear: complete && !Array.isArray(data) ? describe(data.unclear_fields) : '',
      notes: complete && !Array.isArray(data) ? describe(data.notes) : ''
    };
  }

  const emptyState = () => ({ version: 1, candidates: [], confirmed: [] });

  /* Retorno null indica dado gravado ilegível: a interface avisa em vez de sobrescrever em silêncio. */
  function parseState(serialized) {
    if (!serialized) return emptyState();
    try {
      const data = JSON.parse(serialized);
      const valid = data && data.version === 1 && ['candidates', 'confirmed'].every(name =>
        Array.isArray(data[name]) && data[name].every(item => item && typeof item === 'object' && typeof item.id === 'string'));
      return valid ? { version: 1, candidates: data.candidates, confirmed: data.confirmed } : null;
    } catch (e) { return null; }
  }

  function addCandidates(state, games, meta) {
    const known = new Set();
    [...state.candidates, ...state.confirmed].forEach(game => { known.add(exactKey(game)); if (game.extracted) known.add(exactKey(game.extracted)); });
    const added = [];
    games.forEach(raw => {
      const game = pickFields(raw);
      const key = exactKey(game);
      if (known.has(key)) return;
      known.add(key);
      added.push({ ...game, id: meta.newId(), source: 'print_ocr', extracted: { ...game }, extracted_at_utc: meta.now });
    });
    return { state: { ...state, candidates: [...state.candidates, ...added] }, added: added.length, skipped: games.length - added.length };
  }

  function addManual(state, meta) {
    const blank = { ...pickFields(null), id: meta.newId(), source: 'manual', extracted: null, extracted_at_utc: null };
    return { ...state, candidates: [...state.candidates, blank] };
  }

  /* Preserva espaços durante a digitação; a limpeza acontece na confirmação. */
  function editCandidate(state, id, field, value) {
    if (!FIELDS.includes(field)) return state;
    return { ...state, candidates: state.candidates.map(game => game.id === id ? { ...game, [field]: value } : game) };
  }

  function confirmCandidate(state, id, now) {
    const candidate = state.candidates.find(game => game.id === id);
    if (!candidate) return { state, error: 'Partida não encontrada na lista de conferência.' };
    const fields = pickFields(candidate);
    if (!fields.home_team || !fields.away_team) return { state, error: 'Preencha mandante e visitante antes de confirmar.' };
    if (fold(fields.home_team) === fold(fields.away_team)) return { state, error: 'Mandante e visitante não podem ser a mesma equipe.' };
    if (state.confirmed.some(game => matchKey(game) === matchKey(fields))) return { state, error: 'Esta partida já está confirmada para a mesma data.' };
    const original = candidate.extracted;
    const record = {
      id: candidate.id, ...fields, source: candidate.source, extracted: original,
      extracted_at_utc: candidate.extracted_at_utc,
      edited_fields: original ? FIELDS.filter(field => fields[field] !== original[field]) : [],
      missing_fields: FIELDS.filter(field => fields[field] === null),
      confirmed_at_utc: now, status: 'confirmed_not_monitored'
    };
    return { state: { ...state, candidates: state.candidates.filter(game => game.id !== id), confirmed: [...state.confirmed, record] }, error: null };
  }

  const without = (state, list, id) => ({ ...state, [list]: state[list].filter(game => game.id !== id) });

  function exportConfirmed(state, now) {
    return JSON.stringify({
      schema: 'tnl.confirmed_matches.v1', exported_at_utc: now, operational_state: 'OBSERVAR',
      monitoring_active: false, matches: state.confirmed
    }, null, 2);
  }

  return { STORAGE_KEY, FIELDS, parseExtraction, emptyState, parseState, addCandidates, addManual, editCandidate, confirmCandidate, without, exportConfirmed };
});
