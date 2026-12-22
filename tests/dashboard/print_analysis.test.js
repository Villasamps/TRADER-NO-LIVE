const test = require('node:test');
const assert = require('node:assert/strict');
const { format } = require('../../dashboard/print-analysis.js');

test('mostra valores por equipe, preserva zero e marca ausentes', () => {
  const text = format('```json\n' + JSON.stringify({
    match: 'Série B', minute: "67'", score: '1 - 0', teams: { home: 'Avaí', away: 'Náutico' },
    statistics: { escanteios: { home: 8, away: 3 }, cartoes_vermelhos: { home: 0, away: null }, faltas: null }, unclear_fields: ['faltas']
  }) + '\n```');
  assert.equal(text, "Partida: Série B\nMinuto: 67'\nPlacar: 1 - 0\nEquipes: Avaí x Náutico\nEstatísticas:\n  Escanteios: 8 x 3\n  Cartoes vermelhos: 0 x não identificado\n  Faltas: não identificado\nConferir: faltas");
});

test('mantém o texto original quando a resposta não é JSON completo', () => {
  assert.equal(format('Imagem sem texto legível.'), 'Imagem sem texto legível.');
  assert.equal(format('{"match":{"a":1},"sta'), '{"match":{"a":1},"sta');
  assert.equal(format(null), '');
});
