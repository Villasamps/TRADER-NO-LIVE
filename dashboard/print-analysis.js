/* Converte a extração JSON de uma partida em texto conferível. Não calcula nem completa valores. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TNLPrintAnalysis = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LABELS = {
    match: 'Partida', competition: 'Competição', minute: 'Minuto', score: 'Placar', teams: 'Equipes', statistics: 'Estatísticas',
    unclear_fields: 'Conferir', confidence: 'Confiança declarada pela IA', notes: 'Observações', home: 'Mandante', away: 'Visitante'
  };
  const MISSING = 'não identificado';
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isPair = value => isObject(value) && Object.keys(value).length === 2 && 'home' in value && 'away' in value && !isObject(value.home) && !isObject(value.away);
  const show = value => value === null || value === undefined || value === '' ? MISSING : String(value);

  function label(key) {
    if (LABELS[key]) return LABELS[key];
    const text = key.replace(/_/g, ' ').trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function lines(key, value, indent) {
    const name = indent + label(key);
    if (isPair(value)) return [name + ': ' + show(value.home) + ' x ' + show(value.away)];
    if (Array.isArray(value)) {
      if (!value.length) return [];
      return [name + ': ' + value.map(item => typeof item === 'object' && item ? JSON.stringify(item) : show(item)).join(', ')];
    }
    if (isObject(value)) return [name + ':', ...Object.keys(value).flatMap(child => lines(child, value[child], indent + '  '))];
    return [name + ': ' + show(value)];
  }

  /* Se a resposta não for um objeto JSON completo, devolve o texto original sem perder nada. */
  function format(text) {
    const source = String(text || '').trim();
    const start = source.indexOf('{'), end = source.lastIndexOf('}');
    if (start < 0 || end <= start) return source;
    try {
      const data = JSON.parse(source.slice(start, end + 1));
      return Object.keys(data).flatMap(key => lines(key, data[key], '')).join('\n') || source;
    } catch (e) { return source; }
  }
  return { format };
});
