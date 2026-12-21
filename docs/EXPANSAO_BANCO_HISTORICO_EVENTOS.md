# Expansão do banco histórico — auditoria e importadores (2026-12-21)

## Objetivo e limites
Camada de ingestão histórica separada do motor científico V1.0. Importadores escrevem apenas em staging; não publicam dados automaticamente no ledger oficial e não alteram metodologia. Dados agregados (total de corners por equipe) nunca são convertidos em eventos individuais.

## Quadro comparativo

| Fonte | Formato/cobertura documentados | Eventos individuais | Temporalidade | Licença/custo | Status |
|---|---|---|---|---|---|
| Cornerflick | JSON e CSV por partida; CSV/JSON de temporada; 75 competições listadas na página consultada | Amostra real tem cinco gols e timeline, mas nenhum evento de corner; corners só agregado 4-6 | minuto + acréscimo nos gols; sem UTC individual | Compilação CC BY 4.0 com atribuição; dados subjacentes seguem termos próprios | Pendente para corners; parcial para gols |
| StatsBomb Open Data | JSON de competições, temporadas, partidas e eventos; competições selecionadas | Sim: Pass com pass.type=Corner; gol: Shot com shot.outcome=Goal | timestamp relativo ao período, minuto, segundo e período; não UTC absoluto | Open Data para pesquisa com atribuição StatsBomb; verificar termos antes de redistribuição ampla | Aprovado para staging com relógio relativo |
| Wyscout Open Dataset | Coleção Figshare; top 5 ligas 2017/18, WC 2018 e Euro 2016 | Sim, eventos individuais com eventName/subEventName | matchPeriod + eventSec (segundos desde início do período); não UTC absoluto | CC BY 4.0 indicado nos metadados da coleção; conferir licença de cada item | Aprovado para staging, pendente validação do arquivo primário |
| TotalCorner | REST JSON; arquivo anunciado desde 2014, 2.5M+ jogos, 1.700+ ligas; match/today, schedule, view | API anuncia eventos de gol/corner/cartão, mas cobertura de corner individual precisa de teste no payload | minuto/equipe anunciados; UTC/segundos não demonstrados | Trial 30 req/24h após login; VIP €19 primeiro mês, depois €26/mês; passes €12/7d ou €28/30d; 30 req/min | Pendente de trial; sem contratação |
| GoalAPI | Timeline REST por partida, exemplo oficial inclui corners e goals | Sim, kind_name=corner/goal, seq e lado | minute + injury_time + period; sem UTC individual no exemplo | Pacote Live Data exibido a US$419/mês; página de preço mostra também Stats US$255/mês e Odds US$419/mês. Não contratar | Pendente de teste real |

## Amostras reais verificadas

### Cornerflick
Amostra pública: Arsenal 3-2 Manchester United, Premier League, 20-12-2026. O JSON contém ID permanente da partida, fonte subjacente API-Football, licença, last_updated_at, cinco gols e timeline. Um gol em 45+4 usa minute=45, extra=4, clock=45+4'. Os corners aparecem somente como estatística agregada home=4, away=6; nenhum registro individual de corner foi encontrado no array events. Esta amostra é válida para parsing de gol/acréscimo, mas não para importação de corners individuais. O total agregado não será transformado em eventos.

### GoalAPI e TotalCorner
A documentação foi inspecionada, mas nenhum endpoint autenticado foi chamado porque isso exigiria uma chave/conta; não houve contratação nem solicitação de credencial ao usuário. O pacote Live Data do GoalAPI (goalapi.net) aparece a US$419/mês na página de preços consultada. Não confundir com serviços de nome semelhante em outros domínios.

### StatsBomb e Wyscout
A documentação dos esquemas foi inspecionada. Ainda não foi baixado e validado um arquivo de partida de cada coleção nesta execução. Por isso a implementação de seus parsers permanece coberta por testes de contrato, não declarada como importação empírica de amostra.

## Arquitetura de ingestão
O módulo trader_no_live/providers/historical_import.py normaliza registros source-aware para Cornerflick, StatsBomb, Wyscout, GoalAPI e TotalCorner. Preserva payload original e SHA-256, provedor, ID de partida, ID de evento ou hash de fallback, minuto, acréscimo, período, relógio de origem e horário de recebimento. event_timestamp_utc permanece nulo quando a fonte só fornece relógio relativo/minuto. Todos os registros ficam marcados staging_only.

- StatsBomb: corner = Pass com pass.type=Corner; goal = Shot com shot.outcome=Goal. timestamp é relativo ao período.
- Wyscout: matchPeriod e eventSec são preservados como relógio do período; nenhum UTC é derivado.
- GoalAPI: minute, injury_time, period, side e seq são preservados.
- Cornerflick: somente registros explicitamente tipados como corner/goal são importados.
- TotalCorner: parser conservador; só eventos explicitamente rotulados corner/goal entram. O esquema precisa ser confirmado no trial.
- Agregados de escanteios ficam fora do stream de eventos.

Deduplicação por provedor + partida + ID original; sem ID, hash integral. Não fazer reconciliação cross-provider por nome/data isolados. Correspondência composta deve produzir candidatos e confiança, sem fundir automaticamente.

## Política de qualidade e promoção
1. Importar em staging.
2. Validar ID da partida, competição, temporada, data, equipes e placar.
3. Medir cobertura por competição/temporada/partida/tipo.
4. Comparar com a base atual usando primeiro ID do provedor; depois correspondência composta auditável.
5. Não deduplicar entre fontes somente por minuto/tipo/equipe.
6. Promover ao ledger oficial somente após validação de amostra, consistência e licença.
7. Relógio relativo de jogo não equivale a timestamp UTC. Não liquidar janelas com base em timestamp absoluto sem a regra temporal já aprovada.

## Testes
tests/test_historical_import.py cobre o exemplo Cornerflick real sanitizado (gol 45+4), rejeição de agregado, mapeamento de contrato StatsBomb/Wyscout/GoalAPI e deduplicação. Nenhum dataset foi bulk-importado e nenhum banco oficial foi alterado.

## Fontes
- https://cornerflick.com/data
- https://cornerflick.com/football/premier-league/matches/arsenal-vs-manchester-united-premier-league-2026-12-20/data.json
- https://github.com/hudl/open-data
- https://figshare.com/collections/Soccer_match_event_dataset/4415000
- https://support.wyscout.com/matches-wyid-events
- https://www.totalcorner.com/page/api
- https://goalapi.net/en/docs/live-data/timeline
- https://goalapi.net/pricing?lang=en

