# Fase 2 — Auditoria técnica e prova de conceito

Data: 2026-12-21. Branch main. Esta entrega não altera regras científicas nem o motor principal.

## Auditoria do motor
O motor v1.0 é um analisador determinístico de snapshots manuais: favorito pela menor odd pré-jogo 1X2, divergência separada da tabela, estado do placar, sinais recentes de pressão, cartões e decisão OBSERVAR com entry_authorized=false. CLI lê JSON local. Os cinco testes originais cobrem essas regras.
Ainda não existiam cliente HTTP, persistência, reconciliação de IDs, ingestão incremental, deduplicação, timeline persistida nem snapshots automáticos. O campo minute isolado não prova ocorrência estritamente posterior aos marcos.

## Comparação de provedores
| Provedor | Capacidades documentadas | Acesso/custos publicados | Limitação-chave |
|---|---|---|---|
| TotalCorner | Live score, ataques/perigosos, chutes no alvo/fora, posse, corners, timeline de gols/corners/cartões com minuto, odds históricas e in-play, 1.700+ competições anunciadas. | Trial 30 req/24h após login; VIP €19 primeiro mês e depois €26/mês ou €12/7d / €28/30d; 30 req/min. | Exemplo de evento traz minuto, não segundo nem timestamp UTC individual. |
| 5DollarFootballAPI | Fixtures live, score, corners, cards, ataques/perigosos, shots on/off, posse, eventos de gols/corners/cards/substituições, odds pre/live e histórico; dados UTC ISO-8601 em campos documentados. | Conta gratuita sem cartão; Free 60 req/h e 5 ligas principais; Pro US$5/mês em cobrança anual, 137 competições/10 req/min; Ultra US$250/mês anual, 1.600+ competições/40 req/min. | Timeline de eventos documenta minuto inteiro; status registra revisões/retrações. |
| API-Football | Fixtures, eventos de gols/cartões/substituições/VAR, estatísticas por equipe (shots, corners, posse) e odds pre/live. | Chave via dashboard; Free 100 req/dia; Pro US$16/mês. | Eventos descritos não incluem corners; odds live sem histórico no endpoint live. |
| Betfair Historical Data | Histórico time-stamped de preços/mercado Exchange, liquidações e backtest desde 2015. | Cliente registrado e compra/download de pacotes; API histórica exige SSO token. | Histórico de mercado, não feed primário de eventos/estatísticas live. |
| Sportradar Soccer | Timeline, resumo, play-by-play e push de eventos/estatísticas conforme cobertura. | Acesso comercial/contrato; preço não confirmado publicamente. | Cobertura depende do pacote. |

Fontes: https://www.totalcorner.com/page/api ; https://www.totalcorner.com/page/football-corner-inplay-api ; https://5dollarfootballapi.com/docs ; https://5dollarfootballapi.com/status ; https://5dollarfootballapi.com/docs/data-quality ; https://www.api-football.com/documentation-v3 ; https://www.api-football.com/pricing ; https://historicdata.betfair.com/ ; https://developer.sportradar.com/soccer/reference/soccer-overview

## Implementação inicial
Adicionado pacote provider-neutral `trader_no_live.providers`: contratos/tipos normalizados, adaptador read-only 5DollarFootballAPI, cliente HTTP com Bearer token, erros explícitos e persistência append-only JSONL para snapshots/eventos.
Credencial exigida: `TRADER_NO_LIVE_5DOLLAR_API_KEY`. Criar conta gratuita em https://5dollarfootballapi.com/ e guardar a chave como variável de ambiente. Nunca gravar a chave no Git.
O adaptador mapeia IDs/nomes, score, corners, odds opening 1X2, odds in-play e estatísticas, inclusive bloco first_half. Eventos são normalizados com minuto e horário UTC de recepção. Como a documentação de evento só exemplifica minuto inteiro, clock_second e event_timestamp_utc ficam nulos e time_precision=minute_only; nenhuma precisão é inventada.

## Testes e limites
Foram executados localmente 10 testes: cinco do motor original e cinco novos testes unitários de normalização, período, precisão temporal, armazenamento JSONL e ausência de chave. Todos passaram. São testes com payloads controlados, não chamadas reais autenticadas.
Não foi possível executar uma requisição live real nesta sessão porque nenhuma chave foi fornecida; endpoints de API não disponibilizaram payload acessível sem autenticação. Portanto, a integração live ainda não está validada.
Próximos bloqueios: chave gratuita, consulta real em partida em curso, verificação de cobertura da competição-alvo, validação de correções/retrações e semântica do relógio, polling e snapshots nos marcos 30'/78'. A precisão de segundos/UTC por evento continua não comprovada pelo exemplo público 5Dollar.


## Incremento seguinte — integridade temporal e revisões de eventos
Foi adicionada uma camada independente do motor científico:
- `event_windows.evaluate_window` conta corners e goals somente quando existe timestamp absoluto timezone-aware e respeita a regra estrita `snapshot < evento <= fim_da_janela`.
- Eventos sem timestamp, com timestamp inválido ou apenas minuto inteiro são excluídos com motivo explícito; não são tratados como zero nem estimados.
- Duplicatas no mesmo lote são contadas uma única vez por par provedor/ID.
- `EventLedger` mantém revisões append-only; a revisão mais recente define se um evento continua ativo ou foi retraído pelo provedor.
- A/B/C são calculados separadamente conforme o protocolo: A = 2+ corners; B = 1+ gol; C = ambos na mesma janela. C não é inferido pelo produto das probabilidades.

### Testes adicionais
Cinco testes novos cobrem limite estrito do snapshot, limite final inclusivo, ausência de timestamp, duplicidade, retração e timestamps inválidos/sem fuso. Execução local completa após as alterações: **15 testes passaram** (5 motor original, 5 adaptador/armazenamento, 5 integridade temporal). São testes unitários com dados sintéticos de teste; não constituem validação com feed real.

### Limitações ainda abertas
O adaptador 5Dollar ainda não recebe um timestamp absoluto individual demonstrado para cada evento na documentação pública examinada. Portanto, seus eventos atuais marcados `minute_only` continuarão inelegíveis para liquidação pós-marco até que uma chamada autenticada confirme campo temporal adequado ou outro provedor seja integrado. A camada de ledger está pronta para revisões, mas a ingestão do feed ainda precisa mapear os identificadores e sinais reais de retração/correção do fornecedor. Nenhum polling automático ou captura automática dos marcos 30'/78' foi ativado nesta entrega.
