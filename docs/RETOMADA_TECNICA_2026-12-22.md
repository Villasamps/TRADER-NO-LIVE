# Retomada técnica — 2026-12-22

## Escopo
Auditoria de continuidade do TRADER NO LIVE após a interrupção da sessão longa de observação. A metodologia científica V1.0 permanece congelada. Nenhuma regra, limiar, janela ou definição de mercado foi alterada.

## Evidências confirmadas no GitHub

- HEAD da branch `main`: `14f3835f6b91ba8905d93e85c6866af0cb882f24`.
- O commit `14f3835` removeu o gatilho `schedule` e o gatilho `push` do workflow `.github/workflows/phase3-live-observation.yml`; a observação fica apenas manual (`workflow_dispatch`). Isso impede novas sessões recorrentes automáticas.
- Workflow de testes no commit `14f3835`: run `51099565186`, conclusão `success`.
- Publicação do painel após as correções de timeout: run `51067754166`, conclusão `success`.
- Worker Cloudflare: deploy e smoke test completos no run `50895317424`, conclusão `success`. Passaram build Wrangler, deploy, verificação de binding/health, chamada real de `POST /api/chat` com resposta não vazia, chamada multimodal de `POST /api/analyze-prints` com PNG sintético e validação de entrada inválida em `POST /api/identify-list`.
- O smoke test de imagem comprova transporte e resposta multimodal do Worker com imagem sintética; não comprova precisão de OCR em prints esportivos reais.
- O Worker implementa `/api/chat`, `/api/analyze-prints` e `/api/identify-list`. O painel aponta para os endpoints correspondentes. A metodologia do prompt do Worker mantém estado OBSERVAR e proíbe inventar dados ou recomendar/executar apostas.

## Execução longa ainda aberta na consulta
A execução `51062474292` ainda aparece como `in_progress`; o job está no passo de polling. A remoção do agendamento não cancela uma execução já iniciada. A conexão GitHub disponível nesta sessão permite leitura e escrita de arquivos, mas não expõe a ação REST de cancelamento. Não declarar essa execução cancelada sem confirmação no Actions.

## Bloqueios para operação esportiva
1. A integração 5DollarFootballAPI comprovou conectividade autenticada HTTP 200, mas as sessões documentadas retornaram zero partidas live e zero eventos; fixtures agendadas não comprovam cobertura ao vivo.
2. O adaptador observado registra eventos com minuto inteiro e sem timestamp UTC/segundos individual. Isso não permite liquidação temporal estrita após 30:00 ou 78:00.
3. O coletor é somente leitura; ainda não existe fluxo operacional comprovado de lista confirmada -> partidas monitoradas -> snapshots/eventos -> motor V1.0 -> alertas/histórico.
4. O painel ainda exige revisão humana dos dados extraídos. O OCR precisa ser testado com prints esportivos reais.
5. O workflow de deploy do Worker valida e publica, mas não equivale a um teste de cobertura de feed esportivo nem a paper trading.

## Próximas etapas de conclusão
- Confirmar a interrupção da execução antiga no GitHub Actions e preservar qualquer artefato produzido.
- Testar OCR com prints reais de lista e de partida, conferindo campos extraídos e incertezas.
- Validar provedor alternativo com cobertura das competições efetivamente usadas; não contratar serviço sem decisão explícita do operador.
- Implementar persistência e gerenciamento de partidas confirmadas, snapshots, eventos e histórico.
- Integrar motor de análise em modo OBSERVAR, sem execução de apostas.
- Executar teste ponta a ponta e paper monitoring com dados reais, incluindo idade do dado, latência, proveniência e deduplicação.
- Manter entrada automática e recomendação financeira desativadas até validação científica independente.

## Parecer
Painel, Worker, chat e transporte multimodal têm evidência de funcionamento técnico em produção. A leitura precisa de prints reais ainda não foi avaliada. O feed esportivo live e a integridade temporal não estão aprovados. O sistema ainda não está pronto para trading ao vivo; está pronto para avançar para a validação com imagens reais e integração de dados esportivos adequada.


---

## Aditivo de execução — 2026-12-22

### Verificações posteriores

- O workflow de testes do commit documental `bca6b8c48cbcf2b65e5e88dce52f55f0615b8f03` concluiu com sucesso: run `51100037081`, job `test`, incluindo testes do motor publicado V1.0 e da integração raiz.
- O README foi corrigido para refletir o estado real do observador (manual, sem cron/schedule) e incluir o relatório de retomada. Commit: `7ba4392cc1035d6dfa8ea29ef8582b26a502c68e`. Seu workflow de testes concluiu com sucesso: run `51108074607`.
- O documento da Fase 4 recebeu aditivo com as evidências de deploy do Worker, chat e multimodal, e com as pendências reais. Commit: `78173c6b3beabd513325bd797a398699ab509b78`. A execução de testes desse commit foi iniciada e estava em fila na última consulta.
- A execução longa `51062474292` continua `in_progress`; o passo de polling ainda não concluiu. Não há evidência de cancelamento. Os logs ainda não estavam disponíveis para download durante a consulta.

### Auditoria de fluxo do painel

- `dashboard/config.js` aponta a leitura de listas para `/api/identify-list` e a conversa para `/api/chat`.
- A análise de prints de partida deriva `/api/analyze-prints` da URL de chat.
- Os endpoints de lista e partida validam PNG/JPEG/WebP, tamanho e número de arquivos, chamam Workers AI e retornam texto extraído com status de revisão humana.
- A lista extraída ainda não tem tela de confirmação estruturada nem persistência central para criar partidas monitoradas. O painel apresenta a extração para conferência; não dispara monitoramento.
- O endpoint Cloudinary `/api/match-prints` é legado e apenas armazena os arquivos como `received_pending_ocr`; não é parte do fluxo de OCR direto.

### Auditoria temporal do provedor

- Os testes do adaptador confirmam explicitamente que o 5Dollar normaliza eventos com `clock_minute`, sem segundos e sem `event_timestamp_utc`, marcados como `minute_only`.
- O coletor registra o horário de recebimento, mas mantém `event_timestamp_utc = null`; não substitui hora do evento pelo recebimento.
- Identidade de evento no coletor pode ser heurística quando o provedor não fornece ID estável. Isso é útil para auditoria de mudanças, mas não é prova de identidade estável do provedor.
- Portanto, o feed atual não pode liquidar os resultados temporais dos marcos 30:00/78:00 com rigor. Manter esses eventos em observação/staging, sem utilizá-los como verdade temporal.

### Estado após auditoria

Infraestrutura de painel, Worker, chat e transporte multimodal: tecnicamente implantada e smoke-tested. Motor V1.0 e integração de provedor: testes automatizados aprovados. OCR em prints reais, lista confirmada/persistida, feed live útil, IDs de eventos estáveis e timestamps individuais: não aprovados. Estado operacional continua **OBSERVAR**.


### Evidência adicional das sessões completas de observação

Foram baixados e inspecionados os logs de duas execuções concluídas do workflow Fase 3:

| Run | Polls | Partidas live vistas | Competições | Observações de eventos |
|---|---:|---:|---:|---:|
| `50939890810` | 65 | 0 | 0 | 0 |
| `50995448301` | 65 | 0 | 0 | 0 |

As duas execuções terminaram com sucesso técnico e publicaram artefatos, mas o resultado esportivo foi vazio. O sucesso do workflow significa que o coletor executou e salvou o pacote, não que o provedor entregou partidas ao vivo. Os logs mostram uma consulta por ciclo, sem erros de paginação, porém sem partidas. Isso reforça que a integração atual não está aprovada para monitoramento operacional.

A execução mais recente `51062474292` ainda constava em andamento durante a última consulta. Como as duas sessões anteriores já demonstraram 130 ciclos sem partidas live, não há justificativa técnica para manter polling longo recorrente; o workflow permanece apenas manual. A execução já iniciada precisa terminar ou ser cancelada pelo controle do próprio GitHub Actions, pois a conexão de ferramentas disponível aqui não oferece a ação de cancelamento.


## Pesquisa de provedor alternativo — STATSCORE SportsAPI

Consulta à documentação pública oficial em 22/12/2026 identificou a STATSCORE como candidata tecnicamente mais promissora para substituir o 5Dollar no requisito de eventos de futebol:

- O endpoint recomendado para linha do tempo é `GET /v2/events/{id}/important-incidents`; a documentação descreve `minute` e `second`, score no evento e um identificador de incidente (`id`) usado para ordenação e deduplicação.
- O modelo de incidentes documenta estados de confirmação (`tbd`, `confirmed`, `cancelled`), remoções e correções. A integração deve refazer a visão corrente a partir da resposta mais recente e manter um ledger próprio de revisões.
- O catálogo de incidentes do futebol inclui eventos como Goal e Corner. A cobertura exata depende da competição e do pacote contratado.
- A documentação distingue hora de escrita/atualização (`ut`) da hora de jogo (`minute` + `second`); não usar `ut` como horário em que o evento ocorreu.
- A STATSCORE oferece demonstração e cobertura em vários níveis. Uma página oficial de preços de soluções STATSCORE informa valores que tipicamente começam em €1.000, com custo final dependente do pacote e escopo. Isso é um indicativo comercial, não uma cotação vinculante específica do contrato SportsAPI.
- O acesso aos endpoints operacionais exige token; somente alguns endpoints de catálogo funcionam sem token.

**Decisão técnica:** STATSCORE fica classificada como **CANDIDATA PARA DEMONSTRAÇÃO / NÃO CONTRATADA / NÃO TESTADA**. Não foi criada conta, não foi solicitada chave, não foi contratada assinatura e nenhum gasto foi autorizado. Antes de qualquer implementação, exigir demonstração com competições nacionais relevantes, exemplos reais de cantos e gols, IDs estáveis, relógio minuto/segundo, estados de correção/cancelamento, frequência/latência, retenção e proposta comercial por escrito.

Documentação consultada:
- https://developers.statscore.com/concepts/time-and-timezones/
- https://developers.statscore.com/recipes/04-match-timeline/
- https://www.statscore.com/coverage/sportsapi/football/
- https://www.statscore.com/stats-data-for-sports/

Outras referências pesquisadas:
- SportRadar Soccer Live Timelines oferece atualização frequente, mas a documentação esclarece que o campo `time` é hora de criação/atualização do registro no sistema, não o instante em que o fato ocorreu no campo. Não tratar esse campo como timestamp de ocorrência: https://developer.sportradar.com/soccer/reference/soccer-live-timelines
- iSportsAPI documenta eventos individuais de escanteio com `eventId`, minuto e acréscimo, mas sem segundos no esquema público consultado; não atende sozinho ao requisito de precisão temporal estrita: https://www.isportsapi.com/docs.html?id=63


**Ressalva temporal importante sobre STATSCORE:** a documentação detalhada da linha do tempo esclarece que `ut` é o momento em que o registro foi gravado e que `occurred_at` também é tratado como horário de entrega/registro, não como relógio confiável da ocorrência em campo. Portanto, não mapear nenhum dos dois para `event_timestamp_utc`. O valor potencialmente útil para os marcos é o relógio de jogo `minute` + `second`, sempre combinado com a fase/period e com um snapshot de relógio de jogo comparável. Essa reconstrução ainda precisa de amostra live real e validação do contrato do provedor; a STATSCORE continua não aprovada.


## Implementação técnica de precisão temporal — 2026-12-22

Para não depender de timestamps UTC inexistentes no provedor atual, foi adicionada uma segunda via de avaliação temporal, separada da função UTC já existente:

- `evaluate_match_clock_window` avalia eventos pelo relógio oficial cumulativo exibido da partida, em segundos, usando limites estritos `snapshot < evento <= fim da janela`.
- Não deriva relógio a partir de horário de recebimento nem aceita minuto sem segundos; exige identidade estável e relógio em segundos já normalizado pelo adaptador.
- O resultado C continua calculado diretamente como presença simultânea de 2+ cantos e 1+ gol na mesma janela.
- Eventos explicitamente `tbd` ou `cancelled` pelo provedor são excluídos da liquidação.

Também foi criado `trader_no_live/providers/statscore.py`, um **normalizador puro de payload documentado**, sem cliente HTTP nem credenciais. Ele reconhece os incidentes documentados Corner (408) e Goal (413), preserva ID, fase, minuto/segundo, confirmação e timestamps de registro como metadados, e deixa `event_timestamp_utc` nulo. O campo `match_clock_seconds` é construído apenas de minuto+segundo de jogo do payload; `ut` e `occurred_at` não são usados como instante do evento.

**Limite:** isso é uma base de integração e teste de esquema, não uma integração STATSCORE ativa. Ainda exige token de demonstração/contrato, amostras reais de partidas ao vivo e validação de que o pacote contratado entrega Corner e Goal nas competições desejadas. Nenhuma chamada STATSCORE foi realizada.

### Testes após as alterações

- Run `51108622849`: sucesso, motor V1.0 + integração raiz após a inclusão do avaliador de relógio de jogo.
- Run `51108642329`: sucesso, testes após o normalizador STATSCORE.
- Run `51108653383`: sucesso, testes após o filtro de incidentes pendentes/cancelados.
- Smoke autenticado 5Dollar run `51108642262`: sucesso técnico HTTP 200, mas a resposta da janela diária e da lista live foi vazia (0 fixtures em ambos os campos). A autenticação e a API responderam; não houve dados de partidas para validar.
- Smoke 5Dollar run `51108611642`: sucesso técnico; também sem dados de partidas (0 fixtures diárias e 0 live).

O código novo não altera pesos, limiares, mercados, marcos nem definições do método V1.0.


### Validação final do normalizador STATSCORE

A validação de período explícito foi acrescentada ao normalizador: incidentes Corner/Goal sem `event_status_id` reconhecido são rejeitados, evitando inferir a fase da partida pelo minuto isolado. O teste de regressão inicialmente detectou um fixture de teste sem fase; o fixture foi corrigido para refletir o contrato documentado. A execução final após a correção passou integralmente:

- Run `51109020031`: job `test` concluído `success`; motor V1.0 e integração raiz aprovados.
- O smoke 5Dollar da mesma sequência continuou a retornar HTTP 200, mas com `daily_window_fixture_count = 0` e `live_fixture_count = 0`. Logo, conectividade não significa cobertura.


## Correção adicional do painel — 22/12/2026

A auditoria estática do JavaScript encontrou uma expressão regular malformada na construção da URL de `/api/analyze-prints`. O defeito poderia impedir a interpretação do script inline do painel e, consequentemente, interromper os controles de leitura de prints e demais funções inicializadas pelo mesmo script.

Correções aplicadas:
- corrigida a expressão regular que transforma a URL `/api/chat` em `/api/analyze-prints`;
- adicionado `scripts/check_dashboard_js.py`, que extrai os scripts inline do HTML e executa `node --check`;
- incorporada a verificação ao workflow principal de testes com Node.js 22;
- execução CI `51123424330`: **success**. A etapa de sintaxe do JavaScript do painel passou, assim como os testes do motor V1.0 e da integração raiz.

A correção do código está no commit `934556c1426c86cbddfc42c43a7f7629b8019603`; o teste automático foi incorporado no commit `909f4cbf20c836fae3e80c21e29107731dfed518`. A publicação GitHub Pages da correção estava em execução na última consulta. A verificação de sintaxe não substitui o teste manual no navegador Android, que continua pendente.


## Persistência transacional local — 22/12/2026

Foi implementado no pacote raiz `trader_no_live.providers.storage` o componente `SQLiteStore`, preservando o `JsonlStore` legado para compatibilidade.

Capacidades adicionadas:
- grava snapshots e revisões de eventos em transações SQLite;
- registra payload JSON canônico e SHA-256 para auditoria;
- exige proveniência mínima (`provider`, `match_id`, horário de observação/recebimento) e ID estável para eventos;
- mantém revisões de eventos, permitindo consultar o estado corrente por provedor, partida e ID;
- usa WAL, `synchronous=FULL`, timeout de escrita e triggers que bloqueiam UPDATE/DELETE dos registros;
- não transforma desaparecimento de evento em cancelamento: uma revisão `retracted` precisa ser explicitamente gravada.

Validação:
- Run GitHub Actions `51157503364`, commit `3d1fc1008adef093dcb1c974b57fe0eb5adc8aa1`: **success**.
- O job executou a validação JavaScript do painel, os testes do motor publicado V1.0 e os testes de integração raiz.
- A suíte raiz executou **48 testes**, todos aprovados, incluindo seis testes específicos do SQLite (persistência, hash, revisão/retração, identidade obrigatória e bloqueio de alteração/exclusão).

Limite operacional:
- SQLite é persistência local transacional, apropriada para CI e observação controlada em um único runner. **Ainda não é banco central compartilhado**, não sincroniza painel/Worker entre dispositivos e ainda não foi ligado ao coletor live.
- Não foi criado binding D1, banco Cloudflare ou infraestrutura externa porque isso exigiria ID de banco, configuração e permissões que não estão comprovados nesta sessão.
- O feed 5Dollar foi novamente consultado no smoke run `51157463955`: HTTP 200 autenticado, mas `daily_window_fixture_count = 0` e `live_fixture_count = 0`. Logo, a persistência foi validada com dados sintéticos de teste, não com partidas reais.
- O estado permanece **OBSERVAR**. A metodologia V1.0 não foi alterada e nenhum mercado foi habilitado para execução automática.

Próximo bloco: integrar o SQLite ao observador por opção explícita de armazenamento e validar recuperação após interrupção; em paralelo, definir um banco compartilhado somente quando houver infraestrutura autorizada e feed real útil.


## Integração do observador com SQLite — 22/12/2026

Foi conectado o coletor `scripts/observe_live.py` ao `SQLiteStore` por meio da opção explícita `--sqlite-db`.

Comportamento:
- Ao iniciar com um banco existente, o observador restaura o estado corrente dos eventos com identidade fornecida pelo provedor; assim, uma repetição idêntica após reinício não é tratada como evento novo.
- Cada ciclo grava snapshots na tabela append-only.
- Eventos só são gravados no ledger SQLite quando o payload contém ID real do provedor (`id`, `event_id` ou `uuid`). A chave heurística do coletor não é promovida artificialmente a ID estável.
- Eventos sem ID estável continuam registrados nos artefatos JSONL de observação e são contabilizados em `sqlite_events_without_stable_id`, mas não entram no ledger de identidade estável.
- O resumo informa quantos snapshots e eventos foram persistidos no SQLite.

O workflow manual da Fase 3 foi atualizado para passar `--sqlite-db live-observation/observations.sqlite3`; o banco segue junto do pacote de artefatos da execução.

Testes adicionados:
- recuperação do estado após reabrir o mesmo arquivo SQLite;
- repetição de evento com ID real é classificada como `unchanged_repeat` após reinício;
- evento com identidade apenas heurística não é inserido no ledger de eventos.

**Limite importante:** o runner GitHub Actions é efêmero. O SQLite dentro do artefato preserva os dados daquela execução, mas o workflow ainda não baixa automaticamente o banco do artefato anterior para uma nova execução. Portanto, isso comprova recuperação ao reabrir o mesmo arquivo/banco, não continuidade automática entre runs distintas nem armazenamento central compartilhado. A integração entre runs exige um volume persistente ou banco gerenciado autorizado. O feed 5Dollar continua sem fixtures live nos smoke tests; não houve validação com partidas reais. Estado operacional: **OBSERVAR**.


## Verificação complementar — 22/12/2026 (rodada de cinco frentes)

### 1. CI do teste de newline JSONL
- Run `51158325569`, job `test`: conclusão `success`.
- Log confirmou `Ran 50 tests` e `OK`, incluindo testes de restauração SQLite após reinício, rejeição de evento sem ID estável e persistência JSONL.
- O teste de JSONL confirmou que os registros são separados por newline real, não pelos caracteres literais barra+n.

### 2. Smoke test autenticado do provedor atual
- Run `51158294585`, job `smoke`: conclusão `success`.
- O 5DollarFootballAPI respondeu HTTP 200 nas consultas autenticadas, mas retornou `live_fixture_count = 0` e `daily_window_fixture_count = 0`.
- Não foram observados campos estatísticos, eventos nem precisão temporal nessa amostra. Conectividade autenticada não equivale a feed operacional.

### 3. Integridade da persistência SQLite
- Revisão do código confirmou WAL, `synchronous=FULL`, timeout/busy timeout, hash SHA-256 do payload canônico, transações por append e triggers que impedem UPDATE/DELETE.
- Eventos exigem `provider_event_id` não vazio. A consulta de evento corrente seleciona a revisão mais recente por provedor/partida/ID e respeita estado de retração explícito.
- Limite mantido: o arquivo SQLite dentro do runner GitHub Actions não é banco compartilhado e não persiste automaticamente entre execuções independentes.

### 4. Integridade do observador e identidade dos eventos
- O observador preserva snapshots e observações em JSONL, registra recebimento UTC separadamente do tempo de jogo e não inventa segundos nem timestamp de ocorrência.
- A restauração do estado SQLite considera somente eventos com identidade oficial persistida. Chaves heurísticas continuam fora do ledger SQLite de eventos.
- Eventos sem ID oficial permanecem em observação JSONL e são contabilizados como não persistidos no stream SQLite de eventos.

### 5. Governança do workflow e decisão operacional
- O workflow `.github/workflows/phase3-live-observation.yml` permanece exclusivamente manual (`workflow_dispatch`), com janela configurada de 65 ciclos a cada 300 segundos. Não foi iniciado nesta rodada para evitar consumo de execução longa sem feed útil.
- A evidência do smoke test não justifica promover o provedor atual. STATSCORE permanece candidata não contratada e não testada em credenciais reais.
- Metodologia V1.0 permanece congelada. Estado operacional: **OBSERVAR**. Não há autorização para compra, contratação ou execução de apostas.

### Parecer desta rodada
Os 50 testes automatizados passaram e a persistência local recebeu auditoria de implementação. O provedor autenticado segue sem partidas na janela consultada. Portanto, o software de coleta e armazenamento melhorou, mas a validação operacional com dados esportivos reais continua bloqueada pela ausência de feed live útil e de amostra temporal verificável.


## Nova implementação — continuidade do SQLite entre execuções (22/12/2026)

### Problema tratado
O SQLite era criado dentro do runner efêmero. O upload do artefato preservava o arquivo ao fim da sessão, mas o workflow seguinte não recuperava esse banco. Portanto, a restauração após reinicialização do mesmo processo não comprovava continuidade entre runs independentes.

### Implementação
- Criado `scripts/restore_phase3_state.py`: consulta os artefatos do próprio repositório usando o token automático do GitHub Actions, seleciona artefatos Phase 3 não expirados em ordem cronológica, baixa o pacote e extrai somente `observations.sqlite3`.
- A extração limita tamanho do arquivo compactado e do banco, escreve primeiro em arquivo temporário e substitui o destino somente após leitura completa. Artefatos antigos sem SQLite são ignorados.
- O workflow agora concede somente `actions: read` e `contents: read`, restaura o banco antes da coleta e mantém a serialização do grupo de observação.
- `SQLiteStore.checkpoint()` executa checkpoint WAL/TRUNCATE antes do upload para garantir que o banco principal contenha as transações confirmadas.
- O observador executa checkpoint ao encerrar a coleta e o artefato existente continua retido por 30 dias.
- Testes novos cobrem seleção do artefato, extração segura, ausência de banco e checkpoint WAL.

### Evidência e limite de validação
- Commits de implementação: `d819b272`, `63f6b64c`, `5d3d0599`, `feba38b3`, `8c7f44dc`, `8320c297`, `5af8ec12`.
- Execuções CI em acompanhamento nesta atualização: `51163598911`, `51163581854` e `51163614048`; os dois primeiros estavam em andamento e o último em fila no momento do registro.
- A restauração entre runs ainda não foi validada por uma execução real do workflow Phase 3 que gere um novo artefato contendo o SQLite. Artefatos históricos anteriores à implementação não possuem necessariamente o banco; por isso o script os ignora e inicia banco novo quando nenhum artefato compatível existe.
- A continuidade por artefatos é uma ponte de persistência sequencial, não banco central transacional. O workflow deve continuar serializado; não iniciar dois observadores simultâneos. Retenção é limitada a 30 dias e a disponibilidade depende da política de artefatos do GitHub.
- Não foi disparada sessão de 65 ciclos: o feed atual já retornou zero partidas live e não há justificativa para consumir uma janela longa sem fonte de dados útil.

**Estado:** implementação adicionada; validação automatizada em curso; validação real entre duas execuções ainda pendente. Metodologia V1.0 inalterada. Operação permanece **OBSERVAR**.


## Reforço de integridade na restauração SQLite — 22/12/2026

A extração do banco de artefatos agora valida o cabeçalho SQLite e executa `PRAGMA quick_check` em modo somente leitura antes de substituir o arquivo de destino. Arquivos inválidos/corrompidos são rejeitados sem substituir o banco existente; arquivos temporários de validação são removidos em falhas. A rotina de recuperação ignora artefatos Phase 3 corrompidos/incompatíveis e continua procurando um artefato anterior válido. Testes foram adicionados para banco SQLite real, rejeição de arquivo corrompido e fallback para artefato anterior. O CI identificou dois defeitos nos primeiros commits de validação (cabeçalho binário escapado incorretamente e buffers mockados sem rewind); ambos foram corrigidos e o novo teste foi reenviado ao CI. A aprovação final do teste de fallback depende do run mais recente e deve ser conferida antes de declarar esta camada integralmente aprovada.


## Conferência e confirmação da lista de jogos — 22/12/2026

### Implementação
- `dashboard/match-list.js` interpreta a extração de `/api/identify-list` e mantém dois grupos: candidatas e confirmadas. Nenhuma extração é confirmada automaticamente.
- Cada confirmada guarda o valor original lido, os campos corrigidos, os campos ausentes, a origem (print ou manual), o horário da confirmação e `status: confirmed_not_monitored`.
- Resposta da IA cortada: só partidas completas são recuperadas e o painel avisa que podem faltar jogos.
- Persistência em `localStorage`, por navegador, com exportação JSON (`tnl.confirmed_matches.v1`). Não é banco central nem é compartilhada entre aparelhos.
- Corrigida a exibição de `\n` literal nas filas e resultados do painel.

### Evidência
- 11 testes em `tests/dashboard/match_list.test.js`, incluídos no workflow de testes.
- Fluxo verificado em Chromium com resposta de IA **simulada**. A precisão do OCR com prints reais continua não avaliada.

### Situação da Fase 3
- A execução `51062474292`, descrita acima como em andamento, terminou com sucesso após 5h21.
- O artefato da execução `50872803173` foi inspecionado depois; ver a seção seguinte.

### Pendente
- Ligar a lista confirmada ao observador; depende de fonte live aprovada e de armazenamento central autenticado.
- Metodologia V1.0 inalterada. Estado: **OBSERVAR**.

## Primeira observação ao vivo comprovada — run 50872803173

**Corrige registros anteriores** que concluíam que o 5Dollar nunca entregou partidas ao vivo. Os documentos inspecionavam só os artefatos vazios.

### O que foi observado
- 65 consultas, todas HTTP 200, das 18:46 UTC de 21/12 às 00:06 UTC de 22/12, e nenhum erro.
- Chelsea x Aston Villa (Premier League, 27 snapshots) e Athletic Club x Real Betis (La Liga, 28 snapshots), do pré-jogo ao minuto 97/98.
- 57 eventos distintos em 551 observações. Nenhum evento mudou nem desapareceu entre consultas. Não houve amostra de gol anulado.
- Placar, escanteios por equipe, chutes, posse, ataques e xG presentes. O campo `odds` não veio.

### Semântica do feed nessas duas partidas
- `status_code` traz o minuto corrente (`"04"`, `"78"`) ou `"half"`. `minute` da partida veio nulo. Antes do início o status já é `in_play` com código `"0"`.
- O relógio se sobrepõe: `"47"` pode ser acréscimo do 1º tempo ou início do 2º. O evento `period_score` com `first_half` separa os tempos, porque aparece no **fim** do período.
- Em gols e escanteios, `count` é o total da partida, não da equipe. O par tipo + `count` não se repetiu, mas não é um ID garantido pelo fornecedor.
- Eventos de acréscimo aparecem com minuto 45 ou 90, sem o acréscimo discriminado.
- **Hipótese a confirmar:** o minuto do evento parece ser o minuto em curso. Escanteios de minuto 31 e 36 já constavam quando o relógio marcava 30 e 35. Se for assim, "31" significa entre 30:00 e 30:59, e a maioria dos eventos poderia ser separada nos marcos sem segundos. São poucos casos; não usar para liquidação antes de confirmar com o fornecedor ou com mais partidas.

### Defeitos corrigidos
- `normalize_events` lia `period_score` como início do período e marcava eventos do 2º tempo como 1º tempo. Dois testes antigos fixavam essa leitura e foram ajustados à ordem real.
- `normalize_snapshot` não reconhecia `"half"` nem definia o tempo a partir do minuto numérico do feed.
- O observador duplicava o histórico de requisições no resumo após erro do provedor.
- O workflow da Fase 3 passou a sugerir 160 consultas a cada 65 s. O intervalo anterior, de 5 minutos, pulava os marcos 30' e 78'. Com uma página por consulta, 65 s respeitam a cota de 60 por hora.

### Consequência
- O 5Dollar volta a ser candidato para as cinco grandes ligas europeias. A cobertura de ligas brasileiras não foi comprovada.
- O bloqueio de precisão temporal continua: não há segundos nem horário individual. Metodologia V1.0 inalterada. Estado: **OBSERVAR**.

## Queda do Worker e correções — 22/12/2026
- O Worker respondia 404 em todas as rotas, inclusive `/health`. A republicação (run `51189900019`) restaurou o serviço.
- **Causa:** a integração Git da Cloudflare (Workers Builds) publica a cada atualização da `main` a partir da raiz, onde não havia configuração. O Wrangler detectava um site estático e publicava `dashboard/` com o nome `trader-no-live`, por cima do Worker. O comportamento foi reproduzido com `wrangler deploy --dry-run` na raiz da `main`.
- **Correção:** `wrangler.toml` movido para a raiz, como configuração única dos dois processos de publicação. Um teste impede que ele volte a faltar.
- Verificação posterior (run `51190207601`): 24 de 24 respostas 200 em `/health` por cerca de 2 minutos; listas e estatísticas em telas **simuladas** de 1080x2000 lidas corretamente, duas vezes cada, em 8 a 37 segundos. Prints reais continuam não avaliados.
- Limite de espera do painel para imagens: de 45 para 120 segundos. Limite de resposta da IA para listas: de 1.800 para 6.000 tokens, para não cortar listas longas.
- Erros internos do Worker agora voltam com CORS, e o painel distingue falta de conexão, demora, limite de uso e código de acesso.
- A análise de partida é exibida em texto legível, em vez de JSON bruto.
- Código de acesso implementado; depende do secret `TNL_ACCESS_CODE` para ser ativado.

## Restauração do banco da Fase 3 — defeito encontrado na primeira execução real
- Os runs `51193995091` e `51194054226` falharam na etapa de restauração, antes de qualquer coleta. A etapa nunca havia rodado no Actions, e os testes simulavam o download sem redirecionamento.
- O GitHub redireciona o download para outro servidor, e o script repassava o token, que esse servidor recusa. O token agora vai somente ao GitHub; um teste usa um redirecionamento HTTP real.
- Cada execução passa a mostrar, na própria página do run, o resultado da restauração e o resumo da coleta.
- **Validação real:** o run `51195011262` restaurou o banco do run `51194939884`, com `quick_check` aprovado. As duas consultas retornaram zero partidas ao vivo, então a continuidade com dados de jogo ainda precisa ser observada.
- **Worker após a correção de publicação:** a atualização da `main` das 23:12 UTC foi publicada somente pela integração Git da Cloudflare, e o Worker continuou respondendo em `/health` e na leitura de imagens.

## Relatório visual, sugestão experimental E0.1 e prints no chat — 22/12/2026
Pedido do operador: relatório fácil de ler, análise com sugestão de entrada após o print e envio de prints pelo chat.

- **Relatório:** placar, minuto, comparação por barras, motivos e campos para corrigir a leitura. O mesmo relatório aparece na Análise assistida e na Conversação.
- **Chat:** aceita até 8 prints por mensagem. O relatório é incluído no contexto das perguntas seguintes.
- **Sugestão E0.1** (`dashboard/print-analysis.js`): camada separada do motor V1.0, que não foi alterado e continua em `OBSERVAR` com `entry_authorized=False`. As regras são fixas; a IA apenas lê o print e não escolhe a entrada.
- **Resultados possíveis:** faltam dados, aguardar, sem entrada ou entrada possível.
- **Critérios:** pelo menos 3 de 4 sinais (ataques perigosos, chutes, chutes no gol, escanteios) com 60% ou mais para a mesma equipe; equipe empatando ou perdendo, sem expulsos a mais; favorito pelas odds, quando informado, igual à equipe que pressiona; minuto entre 30 e 42 ou entre 78 e 87.
- **Linhas:** 2 ou mais escanteios e 1 ou mais gols além do total atual. Escanteios e gols não são combinados.
- **Dois prints da mesma partida**, com 3 a 20 minutos de diferença, substituem os totais pelo que ocorreu entre eles.

### Limites
- Os limiares foram escolhidos por simplicidade e **não têm validação estatística**. Nenhuma probabilidade, valor esperado ou stake é calculado.
- Com um único print, a sugestão usa totais acumulados. O protocolo V1.0 não aceita isso como prova de pressão recente; o relatório mostra esse ponto em "Contra".
- Sem odds informadas, o favorito fica indefinido e aparece em "Confirme antes".
- Os resultados passaram a ser registrados na etapa seguinte (seção "Histórico e apuração das sugestões").

## Histórico e apuração das sugestões — 23/12/2026
- **Aba Resultados** (`dashboard/suggestion-log.js`, `dashboard/results-view.js`): cada entrada possível é gravada antes do desfecho, com minuto, placar, linha, total do momento e odd anotada.
- **Uma por jogo e por janela:** só a primeira sugestão conta. Prints repetidos do mesmo jogo não inflam a amostra.
- **Apuração:** pelo print posterior da mesma partida (até 4 horas) ou pelos totais digitados. O acerto pode ser marcado antes do fim; o erro, somente quando a janela termina. Números do 2º tempo nunca confirmam acerto de sugestão do 1º tempo.
- **Medição:** escanteios e gols são contados em separado, com intervalo de Wilson de 95% e aviso de amostra pequena abaixo de 30 resultados. A simulação usa R$ 10 por entrada com odd anotada, sem comissão nem slippage.
- **Odd:** agora há um campo por opção. Depois de apurada, a sugestão não aceita nova odd.
- **Cópia:** o histórico fica no navegador (`tnl_suggestions_v1`) e pode ser baixado e restaurado.
- **Continuidade no celular:** a aba aberta e a última análise voltam após recarregar a página.
- O Worker passa a reconhecer partida encerrada (`FT`) e a separar prorrogação (`AET`), que não é usada na apuração.

### Limites
- Trinta resultados são o mínimo para começar a olhar, não uma prova. Os critérios E0.1 não devem ser alterados com base em poucos jogos.
- Se o nome das equipes mudar entre os prints, a apuração automática não ocorre e o resultado precisa ser digitado.
