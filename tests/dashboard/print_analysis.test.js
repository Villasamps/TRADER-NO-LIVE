const test = require('node:test');
const assert = require('node:assert/strict');
const analysis = require('../../dashboard/print-analysis.js');

const pair = (home, away) => ({ home, away });
const raw = (over = {}) => ({
  image_type: 'match_stats', home_team: 'Sporting', away_team: 'Estoril', minute: '79', home_goals: 0, away_goals: 1,
  stats: { attacks: pair(86, 55), dangerous_attacks: pair(60, 25), possession: pair(71, 29), shots_on_target: pair(7, 3), shots_off_target: pair(10, 3), corners: pair(6, 4), yellow_cards: pair(2, 5), red_cards: pair(0, 0) }, ...over
});
const read = over => analysis.parse('```json\n' + JSON.stringify(raw(over)) + '\n```');
const assess = (over, context) => analysis.assess(read(over), context);

test('lê o esquema atual, preserva zero e mantém ausente como null', () => {
  const report = read({ home_goals: null, stats: { red_cards: pair(0, null), corners: pair('6', '4') } });
  assert.deepEqual(report.stats, { red_cards: pair(0, null), corners: pair(6, 4) });
  assert.equal(report.homeGoals, null);
  assert.equal(report.awayGoals, 1);
});

test('aceita os formatos antigos da IA', () => {
  const byName = analysis.parse(JSON.stringify({ teams: pair('A', 'B'), score: '1 - 0', minute: "67'", statistics: { 'Chutes ao gol': pair(7, 2), 'Remates fora do alvo/bloqueados': pair(5, 3), 'Ataque perigoso': pair(60, 30), 'Posse de bola': pair('71%', '29%') } }));
  assert.deepEqual([byName.home, byName.homeGoals, byName.minute], ['A', 1, 67]);
  assert.deepEqual(byName.stats, { shots_on_target: pair(7, 2), shots_off_target: pair(5, 3), dangerous_attacks: pair(60, 30), possession: pair(71, 29) });
  const byTeam = analysis.parse(JSON.stringify({ statistics: { home: { escanteios: 8 }, away: { escanteios: 3 } } }));
  assert.deepEqual(byTeam.stats, { corners: pair(8, 3) });
});

test('resposta sem JSON completo não vira relatório', () => {
  for (const text of ['Imagem ilegível', '{"stats":{"corners"', '', null]) assert.equal(analysis.parse(text), null);
});

test('interpreta minuto, acréscimo e intervalo sem inventar', () => {
  assert.equal(analysis.parseMinute("90+3'").minute, 90);
  assert.equal(analysis.parseMinute('78:12').minute, 78);
  assert.deepEqual(analysis.parseMinute('Intervalo'), { minute: null, halftime: true, finished: false });
  for (const text of ['FT', 'Encerrado', 'Fim de jogo']) assert.deepEqual(analysis.parseMinute(text), { minute: null, halftime: false, finished: true });
  assert.equal(analysis.parseMinute('cerca de 80').minute, null);
  assert.equal(analysis.parseMinute(null).minute, null);
});

test('aos 79 com pressão de quem perde sugere linhas a partir do total atual', () => {
  const result = assess();
  assert.equal(result.status, 'candidata');
  assert.deepEqual(result.options.map(option => option.pick), ['Mais de 11,5 escanteios no jogo', 'Mais de 1,5 gols no jogo']);
  assert.match(result.confirm[0], /favorito/);
  assert.match(result.against[0], /jogo inteiro/);
});

test('no 1º tempo as linhas são do 1º tempo', () => {
  assert.equal(assess({ minute: 33 }).options[0].pick, 'Mais de 11,5 escanteios no 1º tempo');
});

test('fora da janela manda aguardar; perto do fim não sugere', () => {
  const status = minute => { const r = assess({ minute }); return [r.status, r.title]; };
  assert.deepEqual(status(20), ['aguardar', 'Aguarde os 30 minutos']);
  assert.deepEqual(status(67), ['aguardar', 'Aguarde os 78 minutos']);
  assert.deepEqual(status('HT'), ['aguardar', 'Aguarde os 78 minutos']);
  assert.equal(status(44)[0], 'aguardar');
  assert.equal(status(88)[0], 'sem_entrada');
  assert.equal(status('90+2')[0], 'sem_entrada');
  assert.deepEqual(assess({ minute: 67 }).options, []);
  assert.equal(assess({ minute: 67 }).next, 78);
  assert.equal(status('FT')[0], 'encerrada');
});

test('sem minuto, placar ou sinais suficientes não há sugestão', () => {
  assert.match(assess({ minute: null }).summary, /minuto/);
  assert.match(assess({ home_goals: null }).summary, /placar/);
  assert.equal(assess({ stats: { corners: pair(9, 0), dangerous_attacks: pair(60, 10) } }).status, 'sem_base');
});

test('não sugere quando quem pressiona vence, tem expulso ou não é o favorito', () => {
  assert.equal(assess({ home_goals: 2 }).status, 'sem_entrada');
  assert.equal(assess({ stats: { ...raw().stats, red_cards: pair(1, 0) } }).status, 'sem_entrada');
  assert.equal(assess({}, { odds: { home: '4,20', away: '1,80' } }).status, 'sem_entrada');
  const favored = assess({}, { odds: { home: '1,40', away: '7' } });
  assert.equal(favored.status, 'candidata');
  assert.doesNotMatch(favored.confirm.join(' '), /favorito/);
});

test('jogo equilibrado não gera sugestão', () => {
  assert.equal(assess({ stats: { dangerous_attacks: pair(30, 28), shots_total: pair(9, 8), shots_on_target: pair(3, 3), corners: pair(4, 4) } }).status, 'sem_entrada');
});

test('dois prints medem o ritmo recente e revelam pressão que acabou', () => {
  const now = 1000000000;
  const older = stats => [{ id: 'a', at: now - 10 * 60000, home: 'SPORTING', away: 'Estoril', minute: 69, stats: { ...raw().stats, ...stats } }];
  const cooled = assess({}, { now, history: older({}) });
  assert.deepEqual(cooled.recent, { from: 69, to: 79 });
  assert.equal(cooled.status, 'sem_entrada');
  const hot = assess({}, { now, history: older({ dangerous_attacks: pair(48, 24), shots_on_target: pair(4, 3), shots_off_target: pair(8, 3), corners: pair(4, 4) }) });
  assert.equal(hot.status, 'candidata');
  assert.match(hot.reasons[0], /12 a 1 em ataques perigosos entre 69' e 79'/);
  assert.doesNotMatch(hot.against.join(' '), /jogo inteiro/);
});

test('ignora print anterior de outra partida, antigo ou com números maiores', () => {
  const now = 1000000000;
  const old = { id: 'a', at: now - 600000, home: 'Sporting', away: 'Estoril', minute: 69, stats: raw().stats };
  for (const over of [{ home: 'Porto' }, { at: now - 86400000 }, { minute: 30 }, { stats: { ...raw().stats, corners: pair(9, 9) } }]) {
    assert.equal(assess({}, { now, history: [{ ...old, ...over }] }).recent, null);
  }
});

test('odd de equilíbrio e texto do relatório', () => {
  assert.equal(analysis.breakEven('1,80'), 55.6);
  assert.equal(analysis.breakEven('1'), null);
  const report = read();
  const text = analysis.toText(report, analysis.assess(report));
  assert.match(text, /Sporting 0 x 1 Estoril/);
  assert.match(text, /acerto ainda não medido/);
  assert.doesNotMatch(text, /[{}]|undefined|NaN/);
});
