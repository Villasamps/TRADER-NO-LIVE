/* Desenha o relatório de um print. Todo texto entra por textContent/value. */
(function (root) {
  'use strict';
  const analysis = root.TNLPrintAnalysis, results = root.TNLResults;
  const HISTORY_KEY = 'tnl_print_history_v1';
  const TONES = { candidata: 'go', aguardar: 'wait', sem_entrada: 'stop', sem_base: 'wait', encerrada: 'stop' };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function readHistory() {
    try { const rows = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return Array.isArray(rows) ? rows.filter(row => row && row.stats) : []; }
    catch (e) { return []; }
  }
  function remember(entry) {
    const { report } = entry;
    if (report.minute === null || !report.home || !report.away) return;
    const row = { id: entry.id, at: entry.at, home: report.home, away: report.away, minute: report.minute, stats: report.stats };
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify([...readHistory().filter(old => old.id !== entry.id), row].slice(-30))); } catch (e) { /* sem comparação entre prints */ }
  }

  function create(report) { return { id: crypto.randomUUID(), at: Date.now(), report, odds: { home: '', away: '' }, prices: { corners: '', goals: '' }, logged: false }; }
  const prices = entry => { entry.prices = entry.prices || {}; return { corners: analysis.number(entry.prices.corners), goals: analysis.number(entry.prices.goals) }; };
  const evaluate = entry => analysis.assess({ ...entry.report, id: entry.id }, { odds: entry.odds, history: readHistory(), now: entry.at });
  const text = entry => analysis.toText(entry.report, evaluate(entry));

  function list(title, items) {
    const box = el('div', 'rp-list');
    box.append(el('b', '', title));
    const ul = el('ul');
    items.forEach(item => ul.append(el('li', '', item)));
    box.append(ul);
    return box;
  }

  function verdict(entry, result, update) {
    const box = el('div', 'rp-verdict ' + TONES[result.status]);
    box.append(el('div', 'rp-kicker', 'Sugestão experimental'), el('h3', '', result.title), el('p', '', result.summary));
    result.options.forEach(option => {
      const card = el('div', 'rp-option');
      card.append(el('b', '', option.pick), el('span', '', option.meaning));
      const label = el('label', 'rp-odd'), input = el('input'), price = el('p', 'rp-price');
      const explain = () => { const value = analysis.breakEven(entry.prices[option.key]); price.textContent = value === null ? '' : `Só compensa se acertar mais de ${String(value).replace('.', ',')}% das vezes. O sistema ainda não sabe estimar essa chance.`; };
      input.inputMode = 'decimal'; input.maxLength = 8; input.autocomplete = 'off'; input.placeholder = 'Ex.: 1,80'; input.value = entry.prices[option.key] || '';
      input.oninput = () => { entry.prices[option.key] = input.value.trim(); explain(); update(); };
      explain(); label.append(el('span', '', 'Odd agora'), input); card.append(label, price);
      box.append(card);
    });
    if (result.options.length > 1) box.append(el('p', 'rp-note', 'Escolha uma. A chance de as duas acontecerem juntas ainda não foi medida.'));
    if (result.next && entry.report.minute !== null && (entry.report.minute > 45) === (result.next > 45)) box.append(el('p', '', 'Se o print é deste momento, isso será por volta das ' + new Date(entry.at + (result.next - entry.report.minute) * 60000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.'));
    if (result.watch && result.watch.length) box.append(el('p', 'rp-note', 'Mercados para acompanhar: ' + result.watch.join(' e ') + '.'));
    return box;
  }

  function statRow(label, pair, home, away) {
    const row = el('div', 'rp-stat');
    const show = value => value === null ? '–' : String(value).replace('.', ',');
    const total = (pair.home || 0) + (pair.away || 0);
    const bar = el('div', 'rp-bar');
    const fill = el('span');
    fill.style.width = (pair.home === null || pair.away === null || !total ? 50 : pair.home / total * 100) + '%';
    if (pair.home === null || pair.away === null || !total) bar.classList.add('empty');
    bar.append(fill);
    const values = el('div', 'rp-values');
    const left = el('b', '', show(pair.home)), right = el('b', '', show(pair.away));
    left.setAttribute('aria-label', home + ': ' + show(pair.home));
    right.setAttribute('aria-label', away + ': ' + show(pair.away));
    values.append(left, el('span', '', label), right);
    row.append(values, bar);
    return row;
  }

  function render(entry, onChange) {
    remember(entry);
    const { report } = entry, card = el('div', 'report');
    const home = report.home || 'Mandante', away = report.away || 'Visitante';
    const goal = value => value === null ? '?' : String(value);
    const top = el('div', 'rp-top'), result = el('div'), saved = el('div', 'rp-saved');
    const track = () => { results.sync(entry, evaluate(entry), prices(entry)); showSaved(); onChange && onChange(entry); };
    const showSaved = () => { const notes = results.notesFor(entry); saved.replaceChildren(...notes.map(note => el('p', '', note))); saved.hidden = !notes.length; };
    /* Só o primeiro desenho grava; reabrir a conversa não recria o que foi excluído. */
    if (!entry.logged) { results.sync(entry, evaluate(entry), prices(entry)); entry.logged = true; }

    function paint() {
      const assessment = evaluate(entry);
      const clock = report.halftime ? 'Intervalo' : report.finished ? 'Encerrado' : report.minute === null ? 'Minuto não identificado' : report.minute + ' minutos';
      const score = el('div', 'rp-score');
      score.append(el('span', '', home), el('b', '', goal(report.homeGoals) + ' x ' + goal(report.awayGoals)), el('span', '', away));
      top.replaceChildren(score, el('div', 'rp-meta', [report.competition, clock].filter(Boolean).join(' · ')));
      result.replaceChildren(verdict(entry, assessment, track));
      if (assessment.reasons.length) result.append(list(assessment.status === 'sem_entrada' ? 'O que o print mostra' : 'A favor', assessment.reasons));
      if (assessment.against.length) result.append(list('Contra', assessment.against));
      if (assessment.confirm.length) result.append(list('Confirme antes', assessment.confirm));
      if (assessment.recent) result.append(el('p', 'rp-note', `Comparado com o seu print dos ${assessment.recent.from} minutos.`));
    }
    prices(entry); paint(); showSaved();
    card.append(top, result, saved);

    const stats = el('div', 'rp-stats');
    analysis.STATS.filter(([key]) => report.stats[key]).forEach(([key, label]) => stats.append(statRow(label, report.stats[key], home, away)));
    report.others.forEach(item => stats.append(statRow(item.name, item, home, away)));
    card.append(el('h4', '', 'Estatísticas lidas do print'));
    card.append(stats.childElementCount ? stats : el('p', 'rp-note', 'Nenhuma estatística foi identificada. Tente um print mais nítido.'));
    if (report.unclear.length) card.append(el('p', 'rp-note', 'Confira no print: ' + report.unclear.join(', ') + '.'));

    const form = el('details', 'rp-form');
    form.open = (report.minute === null && !report.halftime && !report.finished) || report.homeGoals === null || report.awayGoals === null;
    form.append(el('summary', '', 'Corrigir ou completar'));
    const grid = el('div', 'rp-grid');
    const field = (label, value, mode, apply) => {
      const wrap = el('label', ''), input = el('input');
      wrap.append(el('span', '', label), input);
      input.value = value === null || value === undefined ? '' : value; input.inputMode = mode; input.autocomplete = 'off'; input.maxLength = 8;
      input.oninput = () => { apply(input.value.trim()); remember(entry); paint(); track(); };
      grid.append(wrap);
    };
    field('Minuto', report.halftime ? 'HT' : report.finished ? 'FT' : report.minute, 'text', value => Object.assign(report, analysis.parseMinute(value)));
    field('Gols ' + home, report.homeGoals, 'numeric', value => { report.homeGoals = analysis.integer(value); });
    field('Gols ' + away, report.awayGoals, 'numeric', value => { report.awayGoals = analysis.integer(value); });
    field('Escanteios ' + home, report.stats.corners ? report.stats.corners.home : null, 'numeric', value => setStat('corners', 'home', value));
    field('Escanteios ' + away, report.stats.corners ? report.stats.corners.away : null, 'numeric', value => setStat('corners', 'away', value));
    field('Odd antes do jogo: ' + home, entry.odds.home, 'decimal', value => { entry.odds.home = value; });
    field('Odd antes do jogo: ' + away, entry.odds.away, 'decimal', value => { entry.odds.away = value; });
    function setStat(key, side, value) { report.stats[key] = { home: null, away: null, ...report.stats[key], [side]: analysis.integer(value) }; }
    form.append(grid);
    if (form.open) saved.after(form); else card.append(form);
    card.append(el('p', 'rp-foot', analysis.NOTICE));
    return card;
  }

  /* Converte a resposta do Worker em relatório, com mensagem clara quando não for possível. */
  function fromExtraction(extracted) {
    const report = analysis.parse(extracted);
    if (!report) throw new Error('A leitura veio incompleta. Envie o print de novo.');
    if (report.type === 'match_list') throw new Error('Este print parece ser uma lista de jogos. Use a aba Lista de jogos.');
    if (!Object.keys(report.stats).length && !report.home) throw new Error('Não encontrei estatísticas de futebol neste print. Envie uma imagem mais nítida da partida.');
    return create(report);
  }
  root.TNLReport = { render, text, fromExtraction };
})(window);
