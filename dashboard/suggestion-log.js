/* Histórico das sugestões e apuração do resultado. Lógica pura, sem DOM e sem rede.
 * A sugestão é gravada antes do desfecho. Por jogo e por janela, só a primeira conta. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TNLSuggestionLog = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const STORAGE_KEY = 'tnl_suggestions_v1', SCHEMA = 'tnl.suggestions.v1', RULE = 'E0.1';
  const SAME_GAME_MS = 4 * 3600000, MIN_SAMPLE = 30;
  const MARKETS = { corners: 'Escanteios', goals: 'Gols' };

  const fold = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const sameTeams = (a, b) => Boolean(a.home && a.away) && fold(a.home) === fold(b.home) && fold(a.away) === fold(b.away);
  const count = value => Number.isInteger(value) && value >= 0 ? value : null;
  const sum = (a, b) => count(a) === null || count(b) === null ? null : a + b;
  const settled = row => row.options.every(option => option.result);
  const started = row => row.options.some(option => option.result);

  function totals(report) {
    const corners = report.stats && report.stats.corners;
    return { goals: sum(report.homeGoals, report.awayGoals), corners: corners ? sum(corners.home, corners.away) : null };
  }

  /* prices: { corners, goals } com a odd vista na hora, ou null. */
  function toRow(entry, assessment, prices) {
    const { report } = entry;
    return {
      id: entry.id, at: entry.at, rule: RULE, competition: report.competition, home: report.home, away: report.away,
      minute: report.minute, stage: report.minute <= 45 ? 'first' : 'match', homeGoals: report.homeGoals, awayGoals: report.awayGoals,
      favorite: assessment.favorite, recent: Boolean(assessment.recent),
      options: assessment.options.map(({ key, pick, base, line }) => ({ key, pick, base, line, odd: prices[key] > 1 ? prices[key] : null, result: null, final: null, by: null }))
    };
  }

  /* Grava, atualiza ou retira a sugestão de um print. Depois de apurada, ela não muda. */
  function record(rows, entry, assessment, prices) {
    const old = rows.find(row => row.id === entry.id);
    if (old && started(old)) return { rows, row: old, repeated: false };
    if (assessment.status !== 'candidata') return { rows: old ? rows.filter(row => row !== old) : rows, row: null, repeated: false };
    const row = toRow(entry, assessment, prices || {});
    if (old) return { rows: rows.map(item => item === old ? row : item), row, repeated: false };
    const first = rows.find(item => item.stage === row.stage && sameTeams(item, row) && Math.abs(item.at - row.at) <= SAME_GAME_MS);
    return first ? { rows, row: first, repeated: true } : { rows: [...rows, row], row, repeated: false };
  }

  /* Totais só crescem: passar da linha antes do fim já é acerto; o erro exige o fim da janela. */
  function judge(stage, option, report, total) {
    if (total === null || total < option.base) return null;
    const over = total > option.line, { minute, halftime, finished } = report;
    if (stage === 'first') {
      if (halftime) return over ? 'hit' : 'miss';
      if (finished || minute > 45) return over ? null : 'miss';
      return minute !== null && over ? 'hit' : null;
    }
    if (finished) return over ? 'hit' : 'miss';
    return minute !== null && minute <= 90 && over ? 'hit' : null;
  }

  /* Usa um print posterior da mesma partida para apurar sugestões abertas. Repetir com o mesmo print refaz a apuração. */
  function observe(rows, entry) {
    const { report } = entry, total = totals(report), changed = [];
    const next = rows.map(row => {
      if (row.id === entry.id) return row;
      let touched = false;
      const matches = sameTeams(row, report) && entry.at >= row.at && entry.at - row.at <= SAME_GAME_MS && (report.minute === null || report.minute >= row.minute);
      const options = row.options.map(option => {
        if (option.result && option.by !== entry.id) return option;
        const result = matches ? judge(row.stage, option, report, total[option.key]) : null;
        if (result === option.result && (!result || total[option.key] === option.final)) return option;
        touched = true;
        return { ...option, result, final: result ? total[option.key] : null, by: result ? entry.id : null };
      });
      if (!touched) return row;
      const updated = { ...row, options };
      changed.push(updated);
      return updated;
    });
    return { rows: changed.length ? next : rows, changed };
  }

  /* final: totais das duas equipes no fim da janela. Lança erro em português quando o valor não serve. */
  function settle(rows, id, final) {
    return rows.map(row => {
      if (row.id !== id) return row;
      const options = row.options.map(option => {
        if (option.result) return option;
        const total = count(final[option.key]), name = MARKETS[option.key].toLowerCase();
        if (total === null) throw new Error(`Informe o total de ${name} das duas equipes.`);
        if (total < option.base) throw new Error(`O total de ${name} não pode ser menor que ${option.base}, que já era o número no print.`);
        return { ...option, result: total > option.line ? 'hit' : 'miss', final: total, by: 'manual' };
      });
      return { ...row, options };
    });
  }
  const reopen = (rows, id) => rows.map(row => row.id === id ? { ...row, options: row.options.map(option => ({ ...option, result: null, final: null, by: null })) } : row);

  /* Intervalo de Wilson, 95%. */
  function interval(hits, total) {
    if (!total) return null;
    const z = 1.96, p = hits / total, d = 1 + z * z / total;
    const middle = (p + z * z / (2 * total)) / d, half = z * Math.sqrt(p * (1 - p) / total + z * z / (4 * total * total)) / d;
    return { low: Math.max(0, middle - half), high: Math.min(1, middle + half) };
  }

  /* Cada mercado é medido sozinho: as duas opções do mesmo jogo não são somadas. */
  function summary(rows) {
    return Object.keys(MARKETS).map(key => {
      const options = rows.flatMap(row => row.options.filter(option => option.key === key));
      const done = options.filter(option => option.result), hits = done.filter(option => option.result === 'hit').length;
      const priced = done.filter(option => option.odd);
      return {
        key, label: MARKETS[key], done: done.length, hits, pending: options.length - done.length,
        rate: done.length ? hits / done.length : null, range: interval(hits, done.length), enough: done.length >= MIN_SAMPLE,
        priced: priced.length, units: priced.reduce((total, option) => total + (option.result === 'hit' ? option.odd - 1 : -1), 0)
      };
    });
  }

  const text = value => typeof value === 'string' && value.trim() ? value.trim().slice(0, 160) : null;
  function cleanRow(raw) {
    if (!raw || typeof raw !== 'object' || !text(raw.id) || !Number.isFinite(raw.at) || !Array.isArray(raw.options) || count(raw.minute) === null) return null;
    const options = raw.options.filter(option => option && Object.hasOwn(MARKETS, option.key) && count(option.base) !== null && Number.isFinite(option.line)).map(option => {
      const final = count(option.final), result = final !== null && ['hit', 'miss'].includes(option.result) ? option.result : null;
      return { key: option.key, pick: text(option.pick) || MARKETS[option.key], base: option.base, line: option.line, odd: Number.isFinite(option.odd) && option.odd > 1 ? option.odd : null, result, final: result ? final : null, by: result ? text(option.by) || 'manual' : null };
    });
    if (!options.length) return null;
    return {
      id: text(raw.id), at: raw.at, rule: text(raw.rule) || RULE, competition: text(raw.competition), home: text(raw.home), away: text(raw.away), minute: raw.minute,
      stage: raw.stage === 'first' ? 'first' : 'match', homeGoals: count(raw.homeGoals), awayGoals: count(raw.awayGoals),
      favorite: ['home', 'away'].includes(raw.favorite) ? raw.favorite : null, recent: raw.recent === true, options
    };
  }
  function load(source) {
    let data; try { data = JSON.parse(source || '[]'); } catch (e) { return []; }
    return Array.isArray(data) ? data.map(cleanRow).filter(Boolean) : [];
  }
  const backup = rows => JSON.stringify({ schema: SCHEMA, exported_at: new Date().toISOString(), suggestions: rows }, null, 2);
  /* Junta uma cópia ao histórico atual sem apagar nada; um resultado já apurado prevalece sobre um aberto. */
  function restore(rows, source) {
    let data; try { data = JSON.parse(source); } catch (e) { data = null; }
    if (!data || data.schema !== SCHEMA || !Array.isArray(data.suggestions)) throw new Error('Este arquivo não é uma cópia do histórico deste painel.');
    const merged = new Map(rows.map(row => [row.id, row]));
    let added = 0;
    data.suggestions.map(cleanRow).filter(Boolean).forEach(row => {
      const old = merged.get(row.id);
      if (!old) added++;
      if (!old || (settled(row) && !settled(old))) merged.set(row.id, row);
    });
    return { rows: [...merged.values()].sort((a, b) => a.at - b.at), added };
  }

  return { STORAGE_KEY, MARKETS, MIN_SAMPLE, record, observe, settle, reopen, settled, summary, interval, load, backup, restore };
});
