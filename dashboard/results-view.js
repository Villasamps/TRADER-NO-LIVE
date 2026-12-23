/* Guarda o histórico neste navegador e desenha a aba Resultados. Todo texto entra por textContent/value. */
(function (root) {
  'use strict';
  const log = root.TNLSuggestionLog, STAKE = 10;
  const page = document.getElementById('resultsBody'), notice = document.getElementById('resultsNotice'), tab = document.querySelector('[data-page=resultados]');

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  const button = (label, className, action) => { const node = el('button', className, label); node.type = 'button'; node.onclick = action; return node; };
  const read = () => { try { return log.load(localStorage.getItem(log.STORAGE_KEY)); } catch (e) { return []; } };
  function write(rows) {
    try { localStorage.setItem(log.STORAGE_KEY, JSON.stringify(rows)); } catch (e) { return false; }
    paint();
    return true;
  }
  function say(message) { notice.textContent = message; notice.hidden = !message; }
  const saveFailed = 'Não foi possível guardar neste navegador. Libere espaço ou saia do modo anônimo.';

  /* Passa um print pelo histórico: guarda a sugestão nova e apura as que ele permite. */
  function sync(entry, assessment, prices) {
    const rows = read(), saved = log.record(rows, entry, assessment, prices), seen = log.observe(saved.rows, entry);
    entry.repeated = saved.repeated ? saved.row.minute : null;
    entry.unsaved = seen.rows !== rows && !write(seen.rows);
  }
  /* Frases para o relatório sobre o que ficou no histórico. */
  function notesFor(entry) {
    if (entry.unsaved) return [saveFailed];
    const rows = read(), notes = [];
    if (rows.some(row => row.id === entry.id)) notes.push('Sugestão guardada em Resultados. Depois do jogo, envie o print final para apurar.');
    else if (entry.repeated !== null && entry.repeated !== undefined) notes.push(`Este jogo já tem uma sugestão guardada, dos ${entry.repeated} minutos. Só a primeira conta em Resultados.`);
    rows.forEach(row => row.options.filter(option => option.by === entry.id).forEach(option =>
      notes.push(`Resultado apurado: "${option.pick}" ${option.result === 'hit' ? 'acertou' : 'errou'}, com ${option.final} no total.`)));
    return notes;
  }

  const money = value => (value < 0 ? '−' : '') + 'R$ ' + Math.abs(value).toFixed(2).replace('.', ',');
  const percent = value => Math.round(value * 100) + '%';
  function marketCard(item) {
    const card = el('div', 'card rs-market');
    card.append(el('h3', '', item.label));
    if (!item.done) { card.append(el('p', 'small', item.pending ? 'Nenhum resultado apurado ainda.' : 'Nenhuma sugestão ainda.')); return card; }
    card.append(el('div', 'rs-rate', percent(item.rate)), el('p', '', `${item.hits} ${item.hits === 1 ? 'acerto' : 'acertos'} em ${item.done} ${item.done === 1 ? 'sugestão' : 'sugestões'}`));
    card.append(el('p', 'small', item.enough
      ? `Com essa quantidade, o acerto real deve estar entre ${percent(item.range.low)} e ${percent(item.range.high)}.`
      : `Ainda é cedo para concluir. Espere pelo menos ${log.MIN_SAMPLE} resultados; por enquanto o acerto real pode estar entre ${percent(item.range.low)} e ${percent(item.range.high)}.`));
    card.append(el('p', 'small', item.priced
      ? `Simulação com R$ ${STAKE} por entrada com odd anotada (${item.priced}): ${money(item.units * STAKE)}, sem comissão.`
      : 'Anote a odd no relatório para simular ganho ou perda.'));
    return card;
  }

  function gameCard(row) {
    const card = el('div', 'card rs-game'), goal = value => value === null ? '?' : value;
    const when = new Date(row.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    card.append(el('b', '', `${row.home || 'Mandante'} ${goal(row.homeGoals)} x ${goal(row.awayGoals)} ${row.away || 'Visitante'}`));
    card.append(el('div', 'small', [row.competition, when, `sugestão aos ${row.minute}'`].filter(Boolean).join(' · ')));
    row.options.forEach(option => {
      const line = el('div', 'rs-option');
      line.append(el('span', '', option.pick + (option.odd ? ` · odd ${String(option.odd).replace('.', ',')}` : '')));
      line.append(el('span', 'rs-tag ' + (option.result || 'open'), option.result === 'hit' ? `Acertou (${option.final})` : option.result === 'miss' ? `Errou (${option.final})` : 'Em aberto'));
      card.append(line);
    });
    const actions = el('div', 'rs-actions');
    const remove = button('Excluir', 'rs-link', () => { if (confirm('Excluir esta sugestão do histórico? Isso muda a taxa de acerto.')) write(read().filter(item => item.id !== row.id)); });
    if (!log.settled(row)) {
      const form = el('form', 'rs-form'), inputs = {}, error = el('p', 'rs-error');
      error.setAttribute('role', 'alert');
      row.options.filter(option => !option.result).forEach(option => {
        const label = el('label'), input = el('input');
        input.inputMode = 'numeric'; input.maxLength = 3; input.autocomplete = 'off'; inputs[option.key] = input;
        label.append(el('span', '', `${log.MARKETS[option.key]} das duas equipes ${row.stage === 'first' ? 'no fim do 1º tempo' : 'no fim do jogo'}`), input);
        form.append(label);
      });
      const save = el('button', 'btn', 'Salvar resultado'); save.type = 'submit';
      form.append(save, error);
      form.onsubmit = event => {
        event.preventDefault();
        const final = Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, /^\d+$/.test(input.value.trim()) ? Number(input.value) : null]));
        try { if (!write(log.settle(read(), row.id, final))) error.textContent = saveFailed; } catch (problem) { error.textContent = problem.message; }
      };
      card.append(form);
    }
    if (row.options.some(option => option.result)) actions.append(button('Corrigir resultado', 'rs-link', () => write(log.reopen(read(), row.id))));
    actions.append(remove);
    card.append(actions);
    return card;
  }

  function paint() {
    const rows = read().sort((a, b) => b.at - a.at), open = rows.filter(row => !log.settled(row)), done = rows.filter(log.settled);
    tab.textContent = open.length ? `Resultados (${open.length})` : 'Resultados';
    document.getElementById('backupResults').disabled = !rows.length;
    if (!rows.length) {
      const empty = el('div', 'card rs-empty');
      empty.append(el('b', '', 'Nenhuma sugestão guardada ainda'), el('p', 'small', 'Quando um print gerar uma entrada possível, ela aparece aqui sozinha.'), button('Analisar uma partida', 'btn', () => root.TNLOpenPage('analisar')));
      page.replaceChildren(empty);
      return;
    }
    const markets = el('div', 'rs-markets');
    markets.append(...log.summary(rows).map(marketCard));
    const section = (title, items) => { const box = el('div', 'rs-section'); box.append(el('h2', '', `${title} (${items.length})`), ...items.map(gameCard)); return box; };
    page.replaceChildren(markets, ...(open.length ? [section('Em aberto', open)] : []), ...(done.length ? [section('Apuradas', done)] : []));
  }

  document.getElementById('backupResults').onclick = () => {
    const link = el('a'); link.href = URL.createObjectURL(new Blob([log.backup(read())], { type: 'application/json' }));
    link.download = `trader-no-live-resultados-${new Date().toISOString().slice(0, 10)}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    say('Cópia baixada. Guarde o arquivo em local seguro.');
  };
  document.getElementById('restoreResults').onchange = async event => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    try {
      const { rows, added } = log.restore(read(), await file.text());
      say(write(rows) ? `Cópia restaurada: ${added} ${added === 1 ? 'sugestão adicionada' : 'sugestões adicionadas'}.` : saveFailed);
    } catch (error) { say(error.message); }
  };
  window.addEventListener('storage', event => { if (event.key === log.STORAGE_KEY) paint(); });
  root.TNLResults = { sync, notesFor };
  paint();
})(window);
