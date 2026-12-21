# Fase 3 — observação live e validação temporal

Status: infraestrutura publicada; primeira sessão completa executada com 65 consultas HTTP 200, mas sem partidas live; segunda sessão, disparada pelo agendamento, está em andamento. Nenhum dado esportivo foi fabricado.

## Implementação publicada

- `trader_no_live/providers/fivedollar.py`: consulta `status=live` com `include=events,stats`, paginação por `page`, até 3 páginas por ciclo, limite de 50 fixtures por página (documentação do provedor limita `include` a 50). Registra status HTTP e cabeçalhos de rate limit sem credenciais.
- `scripts/observe_live.py`: coleta somente leitura em ciclos, grava snapshots imutáveis, eventos observados e mudanças entre consultas; cada linha tem horário UTC de recebimento, hash SHA-256 do objeto bruto e payload original da fixture/evento. Logs de console mostram apenas contagens e nomes de competições.
- `.github/workflows/phase3-live-observation.yml`: agenda sessões de observação a cada 6 horas, com até 65 consultas separadas por 5 minutos (janela nominal de 5h20), até 3 páginas por consulta. Artefatos ficam privados no repositório e expiram em 30 dias. Também aceita execução manual pela interface Actions.
- `tests/test_live_observer.py`: testes para repetição, mudança de payload sob identidade heurística, desaparecimento sem falsa retração e proibição de inventar precisão temporal.

## Limites documentados do provedor (consulta em 2026-12-20)

A documentação de `GET /v1/fixtures` declara que:
- `status=live` lista partidas em andamento.
- `include=events,stats` expande a timeline e estatísticas na listagem.
- `include` limita `per_page` a 50; paginação usa `page` e `pagination.has_more`.
- A listagem live sem includes admite até 500 por página; com eventos/estatísticas, o limite prático documentado é 50.
- O plano Free tem 60 requisições/hora, teto de 20/min e cobertura das cinco grandes ligas. A rotina prevista faz 12 consultas/hora quando há apenas uma página; com três páginas, até 36/hora, abaixo de 60/hora e 20/min.
- O exemplo oficial de evento apresenta `type`, `minute`, `team` e `count`; não apresenta ID imutável do evento, segundos ou timestamp UTC individual. Portanto, o normalizador/observador não pode confirmar precisão subminuto.
- A página de qualidade do fornecedor informa, em uma medição agregada publicada em 19-12-2026, que 98,3% de 1.711 gols/escanteios/cartões em 288 partidas foram visíveis em até 2 minutos de jogo; p50 0 min, p95 1 min, máximo 6 min. O fornecedor também reporta 336 eventos retraídos e 427 revisões de minuto durante 55 minutos. Isso é estatística agregada do fornecedor, não observação independente do nosso projeto e não comprova timestamp individual.

## Auditoria de alterações e identidade

O exemplo público não documenta um identificador imutável de evento. O coletor prioriza ID explícito do fornecedor quando presente; sem ID, usa o hash do payload integral para evitar fundir dois eventos distintos de mesmo tipo/equipe. Se o mesmo ID reaparece com payload alterado, registra revisão. Sem ID estável, uma alteração de payload será tratada conservadoramente como desaparecimento + novo evento, não como revisão comprovada. Se um evento some da timeline seguinte, registra-se `not_seen_in_this_complete_poll` e `provider_retraction_confirmed=false`. Ausência isolada nunca é rotulada como retração confirmada. Retração só poderá ser confirmada se o provedor expuser sinal explícito ou se a semântica do endpoint for validada por payloads reais.

## Snapshots, marcos e prevenção de leakage

- Cada snapshot registra `received_at_utc` separado do relógio do provedor.
- O payload original de cada fixture/evento é preservado junto ao hash; não há segundos inventados.
- Eventos no exemplo do fornecedor são minute-only. Horário de recebimento não substitui horário de ocorrência.
- Atraso de publicação do feed significa que um evento pode aparecer em uma consulta posterior ao momento em que ocorreu.
- O coletor não reconstrói automaticamente o segundo exato de 30:00 ou 78:00. O status code/minuto recebido é apenas observação de relógio do fornecedor; não prova snapshot no segundo exato.
- A avaliação A/B/C continua bloqueada para eventos sem timestamp absoluto timezone-aware, conforme a regra estrita já publicada: `snapshot_timestamp_utc < event_timestamp_utc <= window_end_utc`.
- Acréscimos e revisões de minuto são preservados no campo bruto. Até haver formato de acréscimo validado em resposta real, não se converte texto ou minuto inteiro em segundos.
- Não foi alterado nenhum critério científico, nem habilitada aposta/entrada automática.

## Cobertura e execução

### Primeira sessão empírica concluída — run 50715216228

A primeira sessão completa terminou com conclusão `success` em 2026-12-21T07:55:09Z. O job executou 65 ciclos e registrou 65 requisições a `/fixtures`, todas HTTP 200. Os cabeçalhos registraram limite de 60 requisições/hora; o saldo observado variou entre 43 e 59, com seis janelas de reset. A sessão não retornou nenhuma fixture live: `live_fixtures_seen=0`, competições vazias, zero observações de eventos e zero mudanças. Consequentemente, o artefato ZIP contém somente `summary.json`; não há `snapshots.jsonl`, `event_observations.jsonl` ou `event_changes.jsonl`. O SHA-256 local do ZIP baixado coincide com o digest informado pelo GitHub: `38d5beb0f1dc0c6beec4cadfcd18b7126a7abae8e82683a8db2dee2f492fdb8d`. Esta sessão comprova execução recorrente do polling e resposta HTTP bem-sucedida, mas não comprova cobertura esportiva nem qualidade de eventos/timestamps.

### Segunda sessão — agendamento

Foi localizada uma execução com evento `schedule`: run 50750135012, iniciada em 2026-12-21T07:18:54Z, no commit `7608b5655fbcb301c9d35664552fc28688b55593`. Na última consulta, o job estava em polling e ainda não havia artefato. Isso comprova que o gatilho agendado iniciou uma sessão real; a conclusão e o resultado esportivo ainda dependem do término.

A evidência autenticada anterior de duas fixtures agendadas em Premier League inglesa e La Liga espanhola continua sendo apenas evidência de fixtures agendadas, não de partidas live. A agenda do GitHub Actions pode atrasar; não é serviço de streaming em tempo real.

## Critérios de aceite pendentes

1. Uma sessão real com partidas em andamento e pelo menos duas competições retornadas (a primeira sessão completou 65 polls, mas retornou zero partidas live).
2. Payloads reais de gols e escanteios, incluindo revisões/retrações observadas em consultas sucessivas.
3. Validação do formato real de acréscimos e relógio de partida.
4. Timestamp individual confiável por evento para reconstrução pós-30'/78'. Se o fornecedor continuar oferecendo apenas minuto inteiro, este requisito permanece reprovado.
5. Paginação real com `has_more=true` e limites de cota observados em cabeçalhos.

## Fontes técnicas consultadas

- https://5dollarfootballapi.com/docs/fixtures
- https://5dollarfootballapi.com/docs/events
- https://5dollarfootballapi.com/docs/data-quality
- https://5dollarfootballapi.com/pricing

A Fase 3 é uma camada de observação e auditoria. Os resultados desta coleta não autorizam entradas e não alteram a metodologia V1.0.
