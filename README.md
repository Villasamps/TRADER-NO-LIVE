# TRADER NO LIVE

Laboratório experimental de estudos, coleta e auditoria de dados de futebol e mercados ao vivo.

> **Estado atual (22/12/2026):** motor científico V1.0 preservado; testes automatizados do motor e da integração aprovados no GitHub Actions (run 51100037081). Worker Cloudflare + Workers AI implantado e smoke tests de saúde, chat e imagem sintética aprovados. O painel está publicado. O observador da Fase 3 foi alterado para execução exclusivamente manual (`workflow_dispatch`), sem cron ou gatilho por push. O 5Dollar entregou duas partidas ao vivo completas em 21/12 (Premier League e La Liga, run 50872803173), com gols e escanteios por minuto inteiro. Ainda não há timestamp individual de eventos nem reconstrução temporal rigorosa dos marcos 30:00/78:00, e a cobertura de ligas brasileiras não foi comprovada. O sistema permanece em **OBSERVAR**: não executa apostas nem entradas automáticas.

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

Painel e controle de acesso do Worker (Node.js 22):
    node --test tests/dashboard/*.test.js tests/worker/*.test.mjs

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

O run 50872803173 observou duas partidas ao vivo do início ao fim, com 65 consultas HTTP 200, 57 eventos distintos e nenhuma revisão de evento. As sessões vazias que tiveram o log inspecionado (50715216228, 50939890810 e 50995448301) não provam falha do provedor: o plano gratuito cobre as cinco grandes ligas europeias, e a sessão só recebe dados quando uma delas está em campo. Ver o [registro técnico](docs/RETOMADA_TECNICA_2026-12-22.md).

## Limitações e segurança
- Eventos apenas com minuto inteiro não provam ocorrência estritamente após 30:00/78:00.
- Horário de recebimento é armazenado separadamente e nunca substitui o horário real do evento.
- Paginação é limitada por ciclo e pela cota do plano gratuito; não representa cobertura universal.
- Artefatos de observação são enviados como artefatos do Actions, não commitados como dados brutos na branch.
- Não versionar segredos, tokens, arquivos .env, caches, logs locais ou credenciais.
- Não há promessa de lucro nem execução automática. O motor V1.0 permanece em OBSERVAR. O painel mostra uma sugestão experimental (E0.1) por regras fixas, sem validação estatística e sem probabilidade de acerto.

## Estado da auditoria

A continuidade do SQLite entre execuções foi implementada por meio de artefatos do GitHub Actions e restauração no início da Fase 3. A ponte foi validada em duas execuções reais consecutivas: o run 51195011262 restaurou e verificou o banco gerado pelo run 51194939884. O banco ainda estava sem partidas, porque não havia jogo coberto ao vivo no horário.

O Worker aceita um código de acesso único para todas as rotas de IA. A proteção só fica ativa depois que o secret `TNL_ACCESS_CODE` é criado no GitHub e o Worker é republicado (ver [backend](backend/chat/README.md)). Sem esse secret, as rotas continuam abertas. CORS e rate limit não equivalem a autenticação. Não colocar segredo no frontend; exigir Cloudflare Access ou camada autenticada antes de exposição pública ampla. Ver relatório de segurança.

O estado corrente e as evidências verificadas constam no relatório final de auditoria estrutural. O histórico anterior de implantação permanece nos documentos de status e auditoria, com suas datas e ressalvas preservadas.
