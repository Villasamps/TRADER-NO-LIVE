# TRADER NO LIVE

Laboratório experimental de estudos, coleta e auditoria de dados de futebol e mercados ao vivo.

> **Estado atual (22/12/2026):** motor científico V1.0 preservado; testes automatizados do motor e da integração aprovados no GitHub Actions (run 51100037081). Worker Cloudflare + Workers AI implantado e smoke tests de saúde, chat e imagem sintética aprovados. O painel está publicado. O observador da Fase 3 foi alterado para execução exclusivamente manual (`workflow_dispatch`), sem cron ou gatilho por push. Ainda não há comprovação de timestamp individual de eventos, cobertura live útil ou reconstrução temporal rigorosa dos marcos 30:00/78:00. O sistema permanece em **OBSERVAR**: não executa apostas nem entradas automáticas.

## Interface operacional

O painel oferece leitura direta de prints de partidas e listas via Cloudflare Workers AI. A extração de listas gera candidatas; nenhuma partida entra em monitoramento sem confirmação humana. Cada candidata pode ser corrigida, confirmada ou descartada; a lista confirmada fica salva no navegador e pode ser baixada em JSON. Ela ainda não alimenta o observador.

- [Abrir painel inicial](dashboard/index.html)
- [Escopo e arquitetura do módulo operacional e chat](docs/MODULO_OPERACIONAL_PAINEl_CHAT_V0.1.md)
- [Retomada técnica e evidências verificadas — 22/12/2026](docs/RETOMADA_TECNICA_2026-12-22.md)
- [Avaliação comparativa de provedores de eventos live — 22/12/2026](docs/AVALIACAO_PROVEDORES_EVENTOS_LIVE_2026-12-22.md)
- [Auditoria de segurança do Worker — 22/12/2026](docs/AUDITORIA_SEGURANCA_WORKER_2026-12-22.md)
- [Backend Cloudflare Workers AI — código e implantação](backend/chat/README.md)
- [Fase 4 — Central operacional e preparação para análises ao vivo](docs/FASE4_CENTRAL_OPERACIONAL_E_ANALISES_LIVE.md)
- [Fase 5 — Pesquisa de dados ao vivo, hospedagem e Telegram](docs/FASE5_PESQUISA_DADOS_AO_VIVO_HOSPEDAGEM_TELEGRAM.md)

## Metodologia congelada — V1.0
- Favorito de mercado: menor odd pré-jogo 1X2 entre mandante e visitante; empate não define favorito.
- Classificação da tabela é indicador independente; divergências são registradas, não corrigidas artificialmente.
- Estado do favorito (perdendo, empatando, vencendo) é acompanhado separadamente.
- Marcos metodológicos: 30' e 78'.
- Eventos anteriores ao marco são contexto; não podem ser contabilizados como posteriores.
- A = 2+ escanteios; B = 1+ gol; C = A e B na mesma janela. C é estimado diretamente.
- Pressão ofensiva não equivale automaticamente à ocorrência de gol ou escanteio.
- Nenhum limiar científico foi alterado pela integração de provedores.

## Organização do repositório
    TRADER-NO-LIVE/
    ├── .github/workflows/       # testes, smoke autenticado, observação manual live e deploys
    ├── data/                    # orientação para dados; sem bases brutas versionadas
    ├── dashboard/               # interface web operacional inicial
    ├── docs/                    # status, auditorias técnicas e relatórios
    ├── release/TRADER_NO_LIVE_RELEASE_V1.0/
    │   ├── docs/                # documentos oficiais do pacote fundador
    │   ├── data/templates/      # modelos CSV/JSON
    │   ├── src/                 # CLI original
    │   ├── trader_no_live/      # motor determinístico original
    │   ├── tests/               # testes originais
    │   ├── *.docx, *.pdf        # documentos binários originais publicados
    │   └── *.zip                # pacote fundador original
    ├── scripts/                 # smoke test e coletor read-only
    ├── tests/                   # testes da integração e integridade temporal
    └── trader_no_live/providers/ # contratos, adaptador, armazenamento, ledger e janelas

## Documentos de referência
- [Status consolidado e proveniência](docs/PROJECT_STATUS.md)
- [Auditoria técnica de provedores — Fase 2](docs/FASE2_AUDITORIA_PROVEDORES_POC.md)
- [Observação live e validação temporal — Fase 3](docs/FASE3_OBSERVACAO_LIVE_VALIDACAO_TEMPORAL.md)
- [Relatório final de auditoria estrutural](docs/RELATORIO_FINAL_AUDITORIA_ESTRUTURA.md)
- [Aditivo de auditoria estrutural e correção de paginação — 21/12/2026](docs/ADITIVO_AUDITORIA_ESTRUTURAL_2026-12-21.md)
- [Aditivo 2 — integridade temporal e segurança — 21/12/2026](docs/ADITIVO2_AUDITORIA_INTEGRIDADE_SEGURANCA_2026-12-21.md)
- [Relatório histórico de testes do pacote fundador](tests/TEST_EXECUTION_REPORT.md)
- [README do pacote fundador V1.0](release/TRADER_NO_LIVE_RELEASE_V1.0/README.md)

## Testes
Na raiz:
    python -m unittest discover -s tests -v

Lista de partidas do painel (Node.js 22):
    node --test tests/dashboard/match_list.test.js

Motor fundador:
    cd release/TRADER_NO_LIVE_RELEASE_V1.0
    python -m unittest discover -s tests -v

O workflow .github/workflows/tests.yml executa as três suítes separadamente em push e pull request.

## Integração e automação
- Adaptador read-only: trader_no_live/providers/fivedollar.py.
- Secret exigido: TRADER_NO_LIVE_5DOLLAR_API_KEY, configurado no GitHub Actions; nunca inserir a chave no código.
- Smoke test autenticado: .github/workflows/live-feed-smoke.yml.
- Observador: scripts/observe_live.py.
- Agendamento: .github/workflows/phase3-live-observation.yml, sessões limitadas, com artefatos privados de retenção temporária.
- Deploy do painel: .github/workflows/deploy-dashboard-pages.yml (requer GitHub Pages habilitado).

Uma execução autenticada anterior retornou HTTP 200, mas observou apenas duas partidas agendadas em duas competições e nenhum evento live. Isso comprova conectividade básica, não cobertura total, qualidade temporal nem feed live contínuo. A execução manual em andamento deve ser inspecionada após conclusão. Uma execução antiga pode continuar ativa mesmo após a remoção dos gatilhos automáticos.

## Limitações e segurança
- Eventos apenas com minuto inteiro não provam ocorrência estritamente após 30:00/78:00.
- Horário de recebimento é armazenado separadamente e nunca substitui o horário real do evento.
- Paginação é limitada por ciclo e pela cota do plano gratuito; não representa cobertura universal.
- Artefatos de observação são enviados como artefatos do Actions, não commitados como dados brutos na branch.
- Não versionar segredos, tokens, arquivos .env, caches, logs locais ou credenciais.
- Não há promessa de lucro, sinal de aposta ou execução automática. A saída operacional permanece OBSERVAR.

## Estado da auditoria

A continuidade do SQLite entre execuções foi implementada por meio de artefatos do GitHub Actions e restauração no início da Fase 3. A ponte está coberta por testes unitários, mas ainda não foi validada em duas execuções independentes consecutivas contendo um banco SQLite real. Artefatos anteriores inspecionados não continham o banco; a validação ponta a ponta depende de uma nova execução manual controlada.

A auditoria estática do Worker identificou que as rotas multimodais não exigem identidade do operador no código e que a autenticação Bearer do chat é opcional. CORS e rate limit não equivalem a autenticação. Não colocar segredo no frontend; exigir Cloudflare Access ou camada autenticada antes de exposição pública ampla. Ver relatório de segurança.

O estado corrente e as evidências verificadas constam no relatório final de auditoria estrutural. O histórico anterior de implantação permanece nos documentos de status e auditoria, com suas datas e ressalvas preservadas.
