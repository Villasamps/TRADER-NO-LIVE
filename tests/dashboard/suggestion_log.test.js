const test = require('node:test');
const assert = require('node:assert/strict');
const log = require('../../dashboard/suggestion-log.js');
const analysis = require('../../dashboard/print-analysis.js');

const T0 = 1700000000000, MIN = 60000;
const pair = (home, away) => ({ home, away });
let seq = 0;
function print(minute, goals, corners, over = {}) {
  const report = analysis.parse(JSON.stringify({
    home_team: 'Sporting', away_team: 'Estoril', minute, home_goals: goals[0], away_goals: goals[1],
    stats: { dangerous_attacks: pair(60, 25), shots_total: pair(17, 6), shots_on_target: pair(7, 3), corners: corners ? pair(...corners) : null }, ...over.raw
  }));
  return { id: over.id || 'p' + ++seq, at: over.at ?? T0, report };
}
const save = (rows, entry, prices) => log.record(rows, entry, analysis.assess(entry.report), prices);
const results = rows => rows[0].options.map(option => option.result);
const base = (minute = 79, prices) => save([], print(minute, [0, 1], [6, 4]), prices).rows;
const later = (minute, goals, corners, over) => print(minute, goals, corners, { at: T0 + 20 * MIN, ...over });

test('grava a sugestão com linha, total do momento e odd', () => {
  const [row] = base(79, { corners: 1.8, goals: null });
  assert.equal(row.stage, 'match');
  assert.deepEqual(row.options.map(o => [o.key, o.base, o.line, o.odd, o.result]), [['corners', 10, 11.5, 1.8, null], ['goals', 1, 1.5, null, null]]);
});

test('só grava entrada possível e retira a sugestão corrigida', () => {
  const entry = print(79, [0, 1], [6, 4]), rows = save([], entry).rows;
  entry.report.homeGoals = 3;
  assert.deepEqual(save(rows, entry).rows, []);
  assert.deepEqual(save([], print(60, [0, 1], [6, 4])).rows, []);
});

test('no mesmo jogo e janela só a primeira conta; outra janela conta separado', () => {
  const rows = base(33);
  const again = save(rows, print(38, [0, 1], [7, 4], { at: T0 + 5 * MIN }));
  assert.equal(again.repeated, true);
  assert.equal(again.rows.length, 1);
  assert.equal(save(rows, print(80, [0, 1], [8, 4], { at: T0 + 65 * MIN })).rows.length, 2);
  assert.equal(save(rows, print(33, [0, 1], [6, 4], { at: T0 + 7 * 86400000 })).rows.length, 2);
});

test('print final apura acerto e erro', () => {
  const { rows, changed } = log.observe(base(), later('FT', [0, 1], [8, 4]));
  assert.deepEqual(results(rows), ['hit', 'miss']);
  assert.equal(changed.length, 1);
  assert.equal(log.settled(rows[0]), true);
});

test('antes do fim só o acerto pode ser apurado', () => {
  assert.deepEqual(results(log.observe(base(), later(86, [1, 1], [6, 5])).rows), [null, 'hit']);
  assert.deepEqual(results(log.observe(base(), later(105, [2, 1], [9, 5])).rows), [null, null]);
});

test('sugestão do 1º tempo não usa números do 2º tempo como acerto', () => {
  assert.deepEqual(results(log.observe(base(33), later('HT', [0, 1], [8, 4])).rows), ['hit', 'miss']);
  assert.deepEqual(results(log.observe(base(33), later(60, [1, 1], [6, 5])).rows), ['miss', null]);
  assert.deepEqual(results(log.observe(base(33), later('FT', [3, 1], [9, 5])).rows), [null, null]);
});

test('ignora outro jogo, print antigo, dado ausente e número que diminuiu', () => {
  for (const entry of [later('FT', [2, 1], [9, 5], { raw: { home_team: 'Porto' } }), later('FT', [2, 1], [9, 5], { at: T0 - MIN }),
    later('FT', [2, 1], [9, 5], { at: T0 + 86400000 }), later('FT', [null, 1], null), later('FT', [0, 0], [2, 2]), later(70, [2, 1], [9, 5])]) {
    assert.deepEqual(results(log.observe(base(), entry).rows), [null, null]);
  }
});

test('corrigir o print final refaz a apuração; o resultado manual não muda', () => {
  const final = later('FT', [0, 1], [8, 4]), rows = log.observe(base(), final).rows;
  final.report.stats.corners.home = 6;
  assert.deepEqual(results(log.observe(rows, final).rows), ['miss', 'miss']);
  const open = base(), manual = log.settle(open, open[0].id, { corners: 12, goals: 1 });
  assert.deepEqual(log.observe(manual, final).rows, manual);
});

test('resultado manual valida os números e pode ser desfeito', () => {
  const rows = base(), id = rows[0].id;
  assert.throws(() => log.settle(rows, id, { corners: 9, goals: 1 }), /não pode ser menor que 10/);
  assert.throws(() => log.settle(rows, id, { corners: 12, goals: null }), /total de gols/);
  const done = log.settle(rows, id, { corners: 12, goals: 1 });
  assert.deepEqual(results(done), ['hit', 'miss']);
  assert.deepEqual(results(log.reopen(done, id)), [null, null]);
});

test('sugestão apurada não é alterada por edição do print de origem', () => {
  const entry = print(79, [0, 1], [6, 4]);
  const done = log.settle(save([], entry).rows, entry.id, { corners: 12, goals: 1 });
  entry.report.homeGoals = 5;
  assert.deepEqual(save(done, entry).rows, done);
});

test('resumo separa mercados e simula somente o que tem odd', () => {
  const one = (id, odd, corners) => log.settle(save([], print(79, [0, 1], [6, 4], { id }), { corners: odd }).rows, id, { corners, goals: 1 });
  const [corners, goals] = log.summary([...one('a', 2, 12), ...one('b', 1.8, 10), ...one('c', null, 12), ...save([], print(79, [0, 1], [6, 4], { id: 'd' })).rows]);
  assert.deepEqual([corners.done, corners.hits, corners.pending, corners.priced, corners.units, corners.enough], [3, 2, 1, 2, 0, false]);
  assert.deepEqual([goals.done, goals.hits, goals.priced], [3, 0, 0]);
  assert.equal(log.summary([])[0].rate, null);
  const range = log.interval(12, 20);
  assert.ok(Math.abs(range.low - 0.387) < 0.001 && Math.abs(range.high - 0.781) < 0.001);
});

test('cópia de segurança vai e volta; arquivo estranho é recusado', () => {
  const rows = base(), done = log.settle(rows, rows[0].id, { corners: 12, goals: 1 });
  assert.deepEqual(log.restore([], log.backup(done)), { rows: done, added: 1 });
  assert.deepEqual(log.restore(done, log.backup(rows)), { rows: done, added: 0 });
  for (const bad of ['', '[]', '{"schema":"outro","suggestions":[]}']) assert.throws(() => log.restore([], bad), /não é uma cópia/);
  assert.deepEqual(log.load('quebrado'), []);
  assert.deepEqual(log.load(JSON.stringify([null, {}, { id: 'x', at: 1, minute: 3, options: [{ key: 'toString', base: 1, line: 2 }] }])), []);
  assert.deepEqual(log.load(JSON.stringify(done)), done);
});
