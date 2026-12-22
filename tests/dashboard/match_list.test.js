const test = require('node:test');
const assert = require('node:assert/strict');
const list = require('../../dashboard/match-list.js');

const NOW = '2026-12-22T12:00:00.000Z';
const game = (over = {}) => ({ competition: 'Série A', home_team: 'Ceará', away_team: 'Fortaleza', date: '22/12', time: '16:00', ...over });
const meta = () => { let n = 0; return { now: NOW, newId: () => 'id-' + (++n) }; };
const seeded = (...games) => list.addCandidates(list.emptyState(), games, meta()).state;

test('lê JSON puro, cercado por markdown e com texto ao redor', () => {
  const body = JSON.stringify({ games: [game()], unclear_fields: ['time'], notes: null });
  for (const text of [body, '```json\n' + body + '\n```', 'Segue:\n' + body + '\nConfira.']) {
    const result = list.parseExtraction(text);
    assert.equal(result.complete, true);
    assert.deepEqual(result.games, [game()]);
    assert.equal(result.unclear, 'time');
  }
});

test('campos ausentes ficam null, nunca preenchidos', () => {
  const result = list.parseExtraction(JSON.stringify({ games: [game({ date: null, time: 'null', competition: ' ' })] }));
  assert.deepEqual(result.games, [game({ date: null, time: null, competition: null })]);
});

test('resposta cortada recupera só partidas completas e se declara incompleta', () => {
  const full = JSON.stringify({ games: [game({ competition: 'Copa {A} "x" ]' }), game({ home_team: 'Bahia' }), game({ home_team: 'Vitória' })] });
  const result = list.parseExtraction('```json\n' + full.slice(0, full.indexOf('Vitória') + 3));
  assert.equal(result.complete, false);
  assert.deepEqual(result.games.map(g => g.home_team), ['Ceará', 'Bahia']);
});

test('texto sem JSON ou vazio não gera partidas', () => {
  for (const text of ['Nenhuma partida legível.', '', null]) {
    const result = list.parseExtraction(text);
    assert.deepEqual(result.games, []);
    assert.equal(result.complete, false);
  }
  assert.equal(list.parseExtraction('{"games":[]}').complete, true);
});

test('remove duplicata exata, mas mantém horário divergente para o operador decidir', () => {
  const result = list.parseExtraction(JSON.stringify({ games: [game(), game({ home_team: 'CEARA' }), game({ time: '18:00' })] }));
  assert.deepEqual(result.games.map(g => g.time), ['16:00', '18:00']);
});

test('extração vira candidata, nunca confirmada; releitura não duplica', () => {
  const state = seeded(game());
  assert.equal(state.confirmed.length, 0);
  assert.equal(list.addCandidates(state, [game()], meta()).added, 0);
  const edited = list.editCandidate(state, 'id-1', 'time', '17:00');
  assert.equal(list.addCandidates(edited, [game()], meta()).added, 0);
  const confirmed = list.confirmCandidate(edited, 'id-1', NOW).state;
  assert.equal(list.addCandidates(confirmed, [game()], meta()).added, 0);
});

test('confirmação registra correções, lacunas e o valor original', () => {
  const state = list.editCandidate(seeded(game({ time: null })), 'id-1', 'away_team', ' Ferroviário ');
  const { state: next, error } = list.confirmCandidate(state, 'id-1', NOW);
  assert.equal(error, null);
  assert.equal(next.candidates.length, 0);
  const saved = next.confirmed[0];
  assert.equal(saved.away_team, 'Ferroviário');
  assert.equal(saved.extracted.away_team, 'Fortaleza');
  assert.deepEqual(saved.edited_fields, ['away_team']);
  assert.deepEqual(saved.missing_fields, ['time']);
  assert.equal(saved.status, 'confirmed_not_monitored');
});

test('recusa confirmar sem equipe, equipe repetida ou partida já confirmada', () => {
  const refuse = state => {
    const result = list.confirmCandidate(state, 'id-1', NOW);
    assert.ok(result.error);
    assert.equal(result.state, state);
  };
  refuse(seeded(game({ away_team: null })));
  refuse(seeded(game({ away_team: 'CEARA' })));
  const two = seeded(game(), game({ time: '18:00' }));
  assert.ok(list.confirmCandidate(list.confirmCandidate(two, 'id-1', NOW).state, 'id-2', NOW).error);
});

test('partida manual fica identificada como manual', () => {
  let state = list.addManual(list.emptyState(), meta());
  assert.ok(list.confirmCandidate(state, 'id-1', NOW).error);
  state = list.editCandidate(list.editCandidate(state, 'id-1', 'home_team', 'Ceará'), 'id-1', 'away_team', 'Bahia');
  const saved = list.confirmCandidate(state, 'id-1', NOW).state.confirmed[0];
  assert.equal(saved.source, 'manual');
  assert.equal(saved.extracted, null);
});

test('estado gravado sobrevive à ida e volta; dado corrompido é sinalizado', () => {
  const state = list.confirmCandidate(seeded(game(), game({ home_team: 'Bahia' })), 'id-1', NOW).state;
  assert.deepEqual(list.parseState(JSON.stringify(state)), state);
  assert.deepEqual(list.parseState(null), list.emptyState());
  for (const bad of ['{', '{"version":2}', '{"version":1,"candidates":[null],"confirmed":[]}']) assert.equal(list.parseState(bad), null);
});

test('exportação contém somente confirmadas e declara monitoramento inativo', () => {
  const state = list.confirmCandidate(seeded(game(), game({ home_team: 'Bahia' })), 'id-1', NOW).state;
  const data = JSON.parse(list.exportConfirmed(state, NOW));
  assert.equal(data.matches.length, 1);
  assert.equal(data.monitoring_active, false);
  assert.equal(data.operational_state, 'OBSERVAR');
});
