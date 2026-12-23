/* Leitura de um print de partida e sugestão experimental (camada E0.1).
 * Lógica pura, sem DOM e sem rede. Não altera nem substitui o motor V1.0, que segue em OBSERVAR.
 * Nenhuma probabilidade é estimada; valores ausentes ficam null e nunca viram zero. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TNLPrintAnalysis = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const STATS = [
    ['dangerous_attacks', 'Ataques perigosos'], ['shots_on_target', 'Chutes no gol'], ['shots_off_target', 'Chutes fora ou bloqueados'],
    ['shots_total', 'Chutes no total'], ['corners', 'Escanteios'], ['attacks', 'Ataques'], ['possession', 'Posse de bola (%)'],
    ['yellow_cards', 'Cartões amarelos'], ['red_cards', 'Cartões vermelhos'], ['xg', 'Gols esperados (xG)']
  ];
  const LABELS = Object.fromEntries(STATS);
  /* Critérios experimentais: escolhidos para serem simples e visíveis, ainda sem validação estatística. */
  const RULES = {
    share: 0.6, signalsNeeded: 3,
    minTotal: { dangerous_attacks: 10, shots: 5, shots_on_target: 3, corners: 3 },
    minRecent: { dangerous_attacks: 4, shots: 2, shots_on_target: 1, corners: 1 },
    recentMinutes: [3, 20], recentMaxAgeMs: 90 * 60000,
    windows: [{ mark: 30, last: 42, end: 'o fim do 1º tempo', scope: ' no 1º tempo' }, { mark: 78, last: 87, end: 'o fim do jogo', scope: ' no jogo' }]
  };
  const SIGNALS = [['dangerous_attacks', 'ataques perigosos'], ['shots', 'chutes'], ['shots_on_target', 'chutes no gol'], ['corners', 'escanteios']];
  const NOTICE = 'Regra experimental, com acerto ainda não medido. Não use dinheiro com base só nela.';

  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const fold = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const word = value => {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const text = String(value).trim().slice(0, 120);
    return !text || /^(null|none|n\/a|undefined|nao identificado)$/.test(fold(text)) ? null : text;
  };
  function number(value) {
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
    const match = typeof value === 'string' && value.trim().match(/^(\d{1,4}(?:[.,]\d+)?)\s*%?$/);
    return match ? Number(match[1].replace(',', '.')) : null;
  }
  const integer = value => { const n = number(value); return Number.isInteger(n) ? n : null; };

  function parseMinute(value) {
    const text = fold(value);
    if (/^(ht|half|half time|intervalo)$/.test(text)) return { minute: null, halftime: true, finished: false };
    if (/^(ft|full time|fim|fim de jogo|final|encerrad[oa]|terminad[oa]|finalizad[oa])$/.test(text)) return { minute: null, halftime: false, finished: true };
    const match = text.match(/^(\d{1,3})(?:\s*['’:+].*)?$/);
    const minute = match ? Number(match[1]) : null;
    return { minute: minute !== null && minute <= 130 ? minute : null, halftime: false, finished: false };
  }

  function statKey(name) {
    const text = fold(name);
    if (LABELS[text.replace(/ /g, '_')]) return text.replace(/ /g, '_');
    if (/perigos|dangerous/.test(text)) return 'dangerous_attacks';
    if (/xg|gols? esperad/.test(text)) return 'xg';
    if (/escanteio|canto|corner/.test(text)) return 'corners';
    if (/posse|possession/.test(text)) return 'possession';
    if (/amarel|yellow/.test(text)) return 'yellow_cards';
    if (/vermelh|red card/.test(text)) return 'red_cards';
    if (/chute|remate|finaliza|shot/.test(text)) {
      if (/fora|bloque|off/.test(text)) return 'shots_off_target';
      return /gol|alvo|baliza|on target/.test(text) ? 'shots_on_target' : 'shots_total';
    }
    return /^(ataques?|attacks?)$/.test(text) ? 'attacks' : null;
  }

  /* Aceita { nome: {home, away} }, [{name, home, away}] e { home: {nome: valor}, away: {...} }. */
  function statRows(raw) {
    if (Array.isArray(raw)) return raw.filter(isObject).map(row => [row.name, row.home, row.away]);
    if (!isObject(raw)) return [];
    if (isObject(raw.home) && isObject(raw.away)) return [...new Set([...Object.keys(raw.home), ...Object.keys(raw.away)])].map(name => [name, raw.home[name], raw.away[name]]);
    return Object.keys(raw).filter(name => isObject(raw[name]) || Array.isArray(raw[name]))
      .map(name => Array.isArray(raw[name]) ? [name, raw[name][0], raw[name][1]] : [name, raw[name].home, raw[name].away]);
  }

  /* Devolve null quando a resposta não é um objeto JSON completo. */
  function parse(text) {
    const source = String(text || ''), start = source.indexOf('{'), end = source.lastIndexOf('}');
    let data;
    try { data = JSON.parse(source.slice(start, end + 1)); } catch (e) { return null; }
    if (start < 0 || !isObject(data)) return null;
    const teams = isObject(data.teams) ? data.teams : {};
    const teamName = value => word(isObject(value) ? value.name : value);
    const score = isObject(data.score) ? [data.score.home, data.score.away] : (String(data.score || '').match(/^\s*(\d+)\s*[-x:]\s*(\d+)\s*$/i) || []).slice(1);
    const stats = {}, others = [];
    [...statRows(data.stats || data.statistics), ...statRows(data.other_stats)].forEach(([name, home, away]) => {
      const key = statKey(name), pair = { home: number(home), away: number(away) };
      if (pair.home === null && pair.away === null) return;
      if (key && !stats[key]) stats[key] = pair;
      else if (!key && word(name)) others.push({ name: word(name), ...pair });
    });
    const unclear = data.unclear || data.unclear_fields;
    return {
      type: word(data.image_type) || 'match_stats', competition: word(data.competition),
      home: word(data.home_team) || teamName(teams.home), away: word(data.away_team) || teamName(teams.away),
      ...parseMinute(data.minute), homeGoals: integer(data.home_goals ?? score[0]), awayGoals: integer(data.away_goals ?? score[1]),
      stats, others, unclear: Array.isArray(unclear) ? unclear.map(item => LABELS[item] || word(item)).filter(Boolean) : []
    };
  }

  function shots(stats) {
    if (stats.shots_total) return stats.shots_total;
    const on = stats.shots_on_target, off = stats.shots_off_target;
    const sum = side => on && off && on[side] !== null && off[side] !== null ? on[side] + off[side] : null;
    return { home: sum('home'), away: sum('away') };
  }
  const measures = stats => ({ dangerous_attacks: stats.dangerous_attacks, shots: shots(stats), shots_on_target: stats.shots_on_target, corners: stats.corners });
  const known = pair => Boolean(pair && pair.home !== null && pair.home !== undefined && pair.away !== null && pair.away !== undefined);

  /* Compara com um print anterior da mesma partida para medir o que ocorreu entre os dois. */
  function recentWindow(report, history, now) {
    if (report.minute === null || !report.home || !report.away) return null;
    const same = (history || []).filter(old => old.id !== report.id && fold(old.home) === fold(report.home) && fold(old.away) === fold(report.away)
      && old.minute !== null && now - old.at >= 0 && now - old.at <= RULES.recentMaxAgeMs
      && report.minute - old.minute >= RULES.recentMinutes[0] && report.minute - old.minute <= RULES.recentMinutes[1]
      && !(old.minute <= 45 && report.minute > 45));
    if (!same.length) return null;
    const old = same.reduce((best, item) => item.minute < best.minute ? item : best);
    const before = measures(old.stats), after = measures(report.stats), delta = {};
    for (const [key] of SIGNALS) {
      if (!known(before[key]) || !known(after[key])) continue;
      const pair = { home: after[key].home - before[key].home, away: after[key].away - before[key].away };
      if (pair.home < 0 || pair.away < 0) return null;
      delta[key] = pair;
    }
    return Object.keys(delta).length >= RULES.signalsNeeded ? { from: old.minute, to: report.minute, delta } : null;
  }

  function dominance(values, minimum) {
    const found = { home: [], away: [] };
    let available = 0;
    SIGNALS.forEach(([key, label]) => {
      const pair = values[key];
      if (!known(pair)) return;
      available++;
      const total = pair.home + pair.away;
      if (total < minimum[key]) return;
      ['home', 'away'].forEach(side => {
        const other = side === 'home' ? 'away' : 'home';
        if (pair[side] / total >= RULES.share) found[side].push({ key, text: `${pair[side]} a ${pair[other]} em ${label}` });
      });
    });
    const side = found.home.length > found.away.length ? 'home' : found.away.length > found.home.length ? 'away' : null;
    return { available, side, signals: side ? found[side] : [] };
  }

  function favorite(odds) {
    const home = number(odds && odds.home), away = number(odds && odds.away);
    return home > 1 && away > 1 && home !== away ? (home < away ? 'home' : 'away') : null;
  }
  const line = value => String(value).replace('.', ',');

  /* status: encerrada | sem_base | aguardar | sem_entrada | candidata */
  function assess(report, context) {
    const { odds, history, now = Date.now() } = context || {};
    const name = side => side === 'home' ? report.home || 'Mandante' : report.away || 'Visitante';
    const recent = recentWindow(report, history, now);
    const pressure = dominance(recent ? recent.delta : measures(report.stats), recent ? RULES.minRecent : RULES.minTotal);
    const fav = favorite(odds);
    const base = { favorite: fav, recent: recent && { from: recent.from, to: recent.to }, options: [], reasons: [], against: [], confirm: [] };
    const result = (status, title, summary, extra) => ({ ...base, status, title, summary, ...extra });

    if (report.finished) return result('encerrada', 'Partida encerrada', 'Não há mais entrada neste jogo.');
    const missing = [];
    if (report.minute === null && !report.halftime) missing.push('minuto');
    if (report.homeGoals === null || report.awayGoals === null) missing.push('placar');
    if (pressure.available < RULES.signalsNeeded) missing.push('pelo menos três destes: ataques perigosos, chutes, chutes no gol e escanteios');
    if (missing.length) return result('sem_base', 'Falta informação para sugerir', 'Complete abaixo ou envie outro print com: ' + missing.join('; ') + '.');

    const side = pressure.side, other = side === 'home' ? 'away' : 'home';
    const strong = side !== null && pressure.signals.length >= RULES.signalsNeeded;
    const goals = { home: report.homeGoals, away: report.awayGoals };
    base.reasons = pressure.signals.map(signal => `${name(side)}: ${signal.text}${recent ? ` entre ${recent.from}' e ${recent.to}'` : ''}`);
    const when = report.halftime ? 'no intervalo' : `aos ${report.minute}'`;
    if (!strong) return result('sem_entrada', 'Sem entrada agora', `Nenhuma equipe domina com clareza ${when}. São necessários ao menos três sinais do mesmo lado.`);

    const state = goals[side] < goals[other] ? 'perdendo' : goals[side] > goals[other] ? 'vencendo' : 'empatando';
    const pressing = `${name(side)} pressiona mais e está ${state}`;
    if (state === 'vencendo') return result('sem_entrada', 'Sem entrada agora', `${pressing}. Quem já vence tem menos necessidade de atacar.`);
    const reds = report.stats.red_cards;
    if (known(reds) && reds[side] > reds[other]) return result('sem_entrada', 'Sem entrada agora', `${pressing}, mas tem menos jogadores em campo.`);
    if (fav && fav !== side) return result('sem_entrada', 'Sem entrada agora', `${pressing}, mas o favorito pelas odds é ${name(fav)}. A hipótese do projeto é sobre a reação do favorito.`);
    base.reasons.push(state === 'perdendo' ? `${name(side)} está perdendo e precisa do gol` : `${name(side)} está empatando e ainda busca o gol`);
    if (fav) base.reasons.push(`${name(side)} é o favorito pelas odds de antes do jogo`);

    const window = report.halftime ? null : RULES.windows.find(item => report.minute >= item.mark && report.minute <= item.last);
    const has = key => pressure.signals.some(signal => signal.key === key);
    const support = has('dangerous_attacks') || has('shots');
    const scope = window ? window.scope : ' no jogo';
    const options = [];
    if (has('corners') && support) {
      const total = known(report.stats.corners) ? report.stats.corners.home + report.stats.corners.away : null;
      options.push({ key: 'corners', base: total, line: total + 1.5, market: 'Escanteios', pick: `Mais de ${line(total + 1.5)} escanteios${scope}`, meaning: `faltam 2 ou mais; o jogo tem ${total}` });
    }
    if (has('shots_on_target') && support) {
      const total = goals.home + goals.away;
      options.push({ key: 'goals', base: total, line: total + 0.5, market: 'Gols', pick: `Mais de ${line(total + 0.5)} gols${scope}`, meaning: `falta 1 ou mais; o jogo tem ${total}` });
    }
    if (!options.length) return result('sem_entrada', 'Sem entrada agora', `${pressing}, mas os sinais não apontam para escanteios nem gols.`);

    if (!window) {
      const next = !report.halftime && report.minute < 30 ? 30 : report.halftime || report.minute < 78 ? 78 : null;
      if (next === null) return result('sem_entrada', 'Sem entrada agora', `${pressing}, mas resta pouco tempo de jogo.`);
      return result('aguardar', `Aguarde os ${next} minutos`, `${pressing} ${when}. Envie um novo print perto dos ${next}' para confirmar se a pressão continua.`, { next, watch: options.map(option => option.market.toLowerCase()) });
    }
    if (!recent) base.against.push('Os números são do jogo inteiro e podem esconder que a pressão já caiu. Um segundo print, alguns minutos depois, mostra o ritmo atual.');
    if (state === 'empatando') base.against.push('Com empate, a urgência costuma ser menor do que em desvantagem.');
    if (report.minute >= 85) base.against.push('Resta pouco tempo, então o preço e o atraso do print pesam mais.');
    if (!fav) base.confirm.push('Quem era o favorito antes do jogo (informe as odds abaixo).');
    base.confirm.push('Se o placar e o minuto ainda são os do print.', 'A odd oferecida agora e se o mercado está aberto.', 'Escalações, lesões e substituições recentes.');
    return result('candidata', 'Entrada possível: ' + options.map(option => option.market.toLowerCase()).join(' ou '),
      `${pressing} ${when}. Vale até ${window.end}.`, { options });
  }

  /* Chance mínima de acerto para uma odd empatar, antes de comissão. */
  function breakEven(odd) {
    const value = number(odd);
    return value > 1 ? Math.round(1000 / value) / 10 : null;
  }

  function toText(report, assessment) {
    const goal = value => value === null ? '?' : value;
    const show = value => value === null ? 'não identificado' : line(value);
    const rows = [
      `RELATÓRIO DO PRINT: ${report.home || 'Mandante'} ${goal(report.homeGoals)} x ${goal(report.awayGoals)} ${report.away || 'Visitante'}`,
      `Minuto: ${report.halftime ? 'intervalo' : report.finished ? 'encerrada' : report.minute === null ? 'não identificado' : report.minute}`,
      ...STATS.filter(([key]) => report.stats[key]).map(([key, label]) => `${label}: ${show(report.stats[key].home)} x ${show(report.stats[key].away)}`),
      `Sugestão: ${assessment.title}. ${assessment.summary}`,
      ...assessment.options.map(option => `Opção: ${option.pick} (${option.meaning})`)
    ];
    if (assessment.reasons.length) rows.push('A favor: ' + assessment.reasons.join('; '));
    if (assessment.against.length) rows.push('Contra: ' + assessment.against.join(' '));
    return [...rows, NOTICE].join('\n');
  }

  return { STATS, NOTICE, parse, parseMinute, integer, number, assess, breakEven, toText };
});
