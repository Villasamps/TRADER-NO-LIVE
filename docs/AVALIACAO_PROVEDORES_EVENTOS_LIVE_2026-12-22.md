# Avaliação de provedores de eventos live — 22/12/2026

## Objetivo e regra de aprovação

Selecionar fonte para observação de futebol que entregue partidas nacionais de liga, eventos individuais de gol e escanteio, identidade rastreável, relógio de jogo suficiente para reconstrução dos marcos 30:00 e 78:00, correções/retrações e cobertura comprovada das competições utilizadas.

A metodologia científica TRADER NO LIVE V1.0 permanece congelada. Esta avaliação não altera janelas, critérios, mercados ou regras. Nenhum provedor é aprovado apenas por declarar cobertura ampla ou por responder HTTP 200.

## Resultado executivo

| Provedor | Evidência pública útil | Limitação para o requisito temporal | Situação |
|---|---|---|---|
| STATSCORE SportsAPI | Incidentes Corner/Goal, ID do incidente, minuto e segundo, fase e estados de confirmação/cancelamento | Sem credencial e sem amostra real das ligas-alvo; validar relógio e cobertura em demonstração | Candidato técnico prioritário; não contratado/testado |
| GoalAPI | Timeline inclui corner e goal, sequência `seq`, minuto, acréscimo e período | A documentação consultada não apresenta segundos nem ID imutável do evento; sequência ordena, mas não foi documentada como identidade persistente | Candidato de segunda linha; não aprovado |
| iSportsAPI | Escanteios com `eventId`, minuto e acréscimo; eventos de gols/cartões com `eventId`; sincronização por IDs e exclusão/correção | Não documenta segundos no esquema público consultado; exige plano Live Data | Bom candidato para dados por minuto; não atende sozinho à reconstrução estrita em segundos |
| TotalCorner | API com partidas live, estatísticas, cantos, odds e eventos; trial público de 30 chamadas/24h sem cartão | Exemplo público de evento expõe minuto inteiro (`t`); precisa confirmar campo de relógio e identidade de cada evento em resposta real | Melhor opção de teste de baixo atrito, sem assumir precisão suficiente |
| SportDataX | REST + WebSocket, eventos sequenciados e correções; trial de 7 dias anunciado sem cartão | Schema público consultado não confirmou campos de evento Corner/Goal, segundos ou identidade imutável | Candidato para demonstração; esquema insuficiente para aprovação |

## Evidências e interpretação

### STATSCORE
A documentação de linha do tempo recomenda o endpoint de incidentes importantes e descreve IDs, incidentes Corner/Goal, minuto e segundo, fase e estados de confirmação. Os campos `ut` e `occurred_at` são tratados como metadados de registro/entrega, não como hora de ocorrência em campo. O adaptador puro existente preserva essa distinção e mantém `event_timestamp_utc = null`. Para reconstrução, usar somente relógio de jogo minuto+segundo validado e fase explícita.

Fontes:
- https://developers.statscore.com/recipes/04-match-timeline/
- https://developers.statscore.com/concepts/time-and-timezones/
- https://www.statscore.com/coverage/sportsapi/football/

### GoalAPI
A documentação oficial mostra timeline ordenada por `seq`, eventos `corner` e `goal`, campos `minute`, `injury_time` e `period`. O exemplo não contém segundos nem identificador individual imutável. Não converter `seq` em ID estável sem garantia contratual do fornecedor. Não é elegível para liquidação estrita por segundos no estado atual da documentação.

Fonte:
- https://goalapi.net/en/docs/live-data/timeline

### iSportsAPI
O endpoint de cantos retorna `eventId`, minuto e acréscimo; a documentação diz que os eventos podem ser adicionados ou removidos e orienta sincronização por `eventId`. O endpoint geral de eventos também documenta IDs de evento e correções por remoção/adicionamento. O relógio público continua em minuto inteiro.

Fontes:
- https://www.isportsapi.com/docs.html?id=63
- https://www.isportsapi.com/en/docs.html?id=15

### TotalCorner
A documentação anuncia trial de 30 chamadas válido por 24 horas, sem cartão, e descreve endpoints de partidas live, eventos, cantos, estatísticas e odds. A página apresenta exemplos de eventos com tipo, lado e minuto inteiro. Antes de qualquer integração, a amostra de trial deve confirmar o schema exato, IDs, precisão de relógio, cobertura nacional e política de correções. O acesso de produção é pago; nenhum plano foi comprado.

Fontes:
- https://www.totalcorner.com/pt/page/api
- https://www.totalcorner.com/pt/page/football-corner-inplay-api

### SportDataX
A documentação anuncia 4.000+ competições, REST e WebSocket, sequência de eventos, correções e trial de sete dias sem cartão. A documentação pública consultada não bastou para verificar os campos exatos de eventos de canto/gol, segundos e identidade persistente. Exigir exemplo de payload e teste de competição antes de codificar o adaptador.

Fonte:
- https://www.sportdatax.com/en-US/docs

## Próxima sequência técnica sem custo

1. Priorizar demonstração STATSCORE e solicitar payload real de partida das ligas nacionais-alvo, sem contratar.
2. Em paralelo, usar apenas a cota gratuita publicada do TotalCorner se o operador decidir gerar a chave; limitar a prova a poucas chamadas e não expor token em logs.
3. Exigir para cada fonte: match ID estável, event ID estável, Corner e Goal, relógio de jogo com segundo, período, correções/cancelamentos, timestamp de recebimento, cobertura das ligas-alvo, latência e limites de polling.
4. Criar adaptador somente depois de receber payload real e registrar testes de contrato. Até lá, não conectar ao motor de avaliação.
5. Manter o feed 5Dollar em estado não aprovado: testes anteriores retornaram HTTP 200, porém zero partidas live e zero fixtures na janela diária.

## Bloqueios que não podem ser resolvidos apenas por código

- Credencial/demo ou contrato de provedor com acesso a eventos.
- Evidência de cobertura nas competições nacionais efetivamente monitoradas.
- Amostras reais para validar IDs, correções, relógio e latência.
- Teste de OCR com prints reais e revisão humana da extração.
- Teste operacional ponta a ponta e paper monitoring com partidas reais.

**Estado operacional: OBSERVAR.** Nenhuma recomendação ou execução automática de aposta é habilitada por esta pesquisa.
