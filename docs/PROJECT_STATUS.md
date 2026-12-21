# TRADER NO LIVE — status de implantação e proveniência

**Registro:** 2026-12-20  
**Repositório:** `Villasamps/TRADER-NO-LIVE` (privado)  
**Release alvo:** pacote fundador V1.0

## 1. Regras metodológicas preservadas

1. O favorito é definido prioritariamente pela menor odd pré-jogo 1X2 entre mandante e visitante.
2. A classificação na tabela é um indicador independente.
3. Divergências entre favorito de mercado e tabela devem ser registradas separadamente; não devem ser corrigidas ou forçadas.
4. Os estados do favorito (perdendo, empatando e vencendo) são analisados separadamente.
5. Os marcos operacionais são 30' e 78'.
6. Eventos anteriores ao marco são contexto e não resultado pós-marco.
7. Os desfechos A (2+ escanteios), B (1+ gol) e C (ambos na mesma janela) são independentes; C precisa ser estimado diretamente.
8. Pressão ofensiva não é sinônimo automático de ocorrência de escanteio ou gol.
9. O motor inicial é experimental e apenas orienta OBSERVAR; não automatiza entradas.

## 2. Evidência confirmada na documentação legível

O Documento de Consolidação V1.0 e o Resumo Executivo V1.0 descrevem uma análise exploratória agregada por equipe-partida e estado no intervalo (não filtrada pelo favorito de mercado):

| Estado no intervalo | Média de escanteios no 2º tempo | Percentual com 2+ |
|---|---:|---:|
| Perdendo | 2,9519 | 73,69% |
| Empatando | 2,6298 | 67,82% |
| Vencendo | 2,2093 | 60,96% |

Esses números **não** são taxas pós-78 e **não** validam a hipótese pós-marco. A amostra não tem timestamps individuais suficientes de escanteios para provar eventos após 78'. A correspondência exata entre odds pré-jogo e a amostra também é insuficiente para identificar o favorito de mercado em todos os jogos.

O resumo executivo informa que o motor determinístico inicial tinha cinco testes unitários aprovados. O código e os testes originais ainda precisam ser recuperados e reexecutados neste repositório; a informação histórica não substitui uma execução reproduzível aqui.

## 3. Proposta de organização do acervo

A estrutura abaixo é um mapa organizacional proposto. Ela não afirma que todos os arquivos foram importados:

```text
TRADER-NO-LIVE/
├── README.md
├── docs/
│   ├── PROJECT_STATUS.md
│   ├── founding-release/
│   │   ├── TRADER_NO_LIVE_Documento_Consolidacao_V1.0.docx
│   │   ├── TRADER_NO_LIVE_Resumo_Executivo_V1.0.pdf
│   │   └── TRADER_NO_LIVE_RELEASE_V1.0.zip
│   └── scientific-studies/
│       └── (estudos originais e sínteses devem ser preservados sem sobrescrita)
├── src/
│   └── (código original do pacote fundador, a importar)
├── tests/
│   └── (testes originais do pacote fundador, a importar)
├── config/
│   └── (configurações originais, a importar)
├── data/
│   ├── raw/
│   ├── staging/
│   └── README.md
└── reports/
    └── README.md
```

## 4. Proveniência e bloqueio de importação

O Library da sessão lista o arquivo `TRADER_NO_LIVE_RELEASE_V1.0.zip` em `/Trader no Live/`, com tamanho listado de 60.716 bytes, e também lista o pacote alternativo `TRADER_NO_LIVE_PACOTE_FUNDADOR_v1.0.zip`. Os bytes de ambos foram solicitados para materialização, mas o serviço de arquivos retornou que esses arquivos de projeto não têm caminho autorizado de materialização raw nesta sessão. A tentativa de leitura integral dos ZIPs também falhou. Portanto, o conteúdo interno, a árvore exata e os checksums do pacote não foram verificados e nenhum arquivo interno do ZIP foi publicado.

Os arquivos DOCX/PDF individuais do release aparecem legíveis no Library, mas não estão disponíveis como bytes para upload nesta sessão. Não foram convertidos nem recriados, para evitar afirmar que um original foi preservado quando isso não ocorreu.

## 5. Preservação do acervo científico

Há documentos posteriores catalogados no Library — estudos científicos, protocolos, planilhas, relatórios de auditoria e bases de staging. Eles não fazem parte automaticamente do pacote fundador V1.0 e não devem ser descartados, renomeados ou substituídos. Quando forem importados, preservar nomes e versões e manter seus diretórios de origem identificáveis. Dados de staging e arquivos grandes devem ser tratados separadamente da documentação do release.

## 6. Pendências de implantação

- [ ] Recuperar os bytes do ZIP fundador e conferir sua árvore interna.
- [ ] Importar os arquivos do pacote sem alterar seus caminhos originais.
- [ ] Conferir colisões de nomes antes de cada escrita.
- [ ] Publicar os documentos individuais originais e registrar hashes SHA-256.
- [ ] Executar os testes unitários no ambiente do repositório.
- [ ] Adicionar CI para testes e validação de estilo/contratos.
- [ ] Integrar provedores reais de eventos timestamped e odds ao vivo.
- [ ] Auditar latência, cobertura, precisão temporal, mercados, suspensões e preços executáveis.
- [ ] Construir snapshots sem leakage nos marcos definidos.
- [ ] Fazer validação temporal e paper trading.

## 7. Critério de confiança

Só considerar um artefato publicado quando o arquivo existir na branch remota e puder ser listado/recuperado do GitHub. Só considerar uma execução de teste confirmada quando o comando for executado e o resultado estiver registrado. Não inferir sucesso operacional a partir de resumos antigos.


## 8. Auditoria final da publicação documental V1.0 — 2026-12-21

Auditoria realizada na branch `main` após a publicação manual dos dois documentos.

### 8.1 Documentos confirmados no remoto

| Arquivo | Caminho remoto | Bytes | Git blob SHA |
|---|---|---:|---|
| Documento de Consolidação V1.0 | `release/TRADER_NO_LIVE_RELEASE_V1.0/TRADER_NO_LIVE_Documento_Consolidacao_V1.0.docx` | 38.049 | `66937398d4ecac728a7f26421614af3533d7047d` |
| Resumo Executivo V1.0 | `release/TRADER_NO_LIVE_RELEASE_V1.0/TRADER_NO_LIVE_Resumo_Executivo_V1.0.pdf` | 2.969 | `bb9e13f50a106589bbe39fb048c033f7e04e24c1` |

Commit que publicou os dois arquivos: `c60b26ac461293a5a55e1a22338e0f583e5d9477` (`Add files via upload`, 2026-12-21 01:47:07 UTC). O commit contém exatamente esses dois arquivos.

### 8.2 Árvore verificada do pacote

```text
release/TRADER_NO_LIVE_RELEASE_V1.0/
├── .github/
│   └── workflows/
│       └── tests.yml
├── .gitignore
├── CHANGELOG.md
├── README.md
├── TRADER_NO_LIVE_Documento_Consolidacao_V1.0.docx
├── TRADER_NO_LIVE_RELEASE_V1.0.zip
├── TRADER_NO_LIVE_Resumo_Executivo_V1.0.pdf
├── data/
│   └── templates/
│       ├── event_log.csv
│       ├── live_match_input.json
│       └── prediction_log.csv
├── docs/
│   ├── ARQUITETURA_E_ROADMAP.md
│   ├── ESTADO_DOS_DADOS.md
│   ├── PLANO_DE_OPERACAO.md
│   ├── PROTOCOLO_OPERACIONAL_V1.0.md
│   └── SCHEMA_EVENTOS.md
├── requirements.txt
├── src/
│   └── cli.py
├── tests/
│   └── test_engine.py
└── trader_no_live/
    └── engine.py
```

O ZIP está presente no caminho `release/TRADER_NO_LIVE_RELEASE_V1.0/TRADER_NO_LIVE_RELEASE_V1.0.zip`, com 60.716 bytes. Os arquivos de código, testes, documentação e templates listados acima permanecem na árvore remota.

### 8.3 Preservação e README

- ZIP fundador: presente no remoto, 60.716 bytes.
- Código e testes: presentes; os blobs de `src/cli.py`, `trader_no_live/engine.py` e `tests/test_engine.py` permanecem com os mesmos SHAs registrados antes da publicação documental.
- Documentação e templates preexistentes do pacote: permanecem listados na árvore.
- README da raiz: não alterado nesta publicação; Git blob SHA permanece `85e5da890763545ca965627683c300c5bb1de654` (4.033 bytes conforme árvore Git).
- O commit documental contém somente os dois documentos DOCX/PDF; não alterou README, código, testes ou ZIP.

### 8.4 Quadro de implantação

**Concluído**
- [x] Confirmar repositório privado correto e branch `main`.
- [x] Publicar e confirmar os dois documentos binários originais.
- [x] Registrar tamanhos e Git blob SHAs.
- [x] Confirmar ZIP, código, testes, templates e documentos preexistentes na árvore.
- [x] Confirmar que o README da raiz não foi alterado pela publicação.
- [x] Registrar o commit da publicação documental.

**Pendente / fora do escopo desta auditoria**
- [ ] Verificar checksums SHA-256 dos arquivos binários contra cópias-fonte locais; os valores acima são Git blob SHAs, não SHA-256.
- [ ] Integrar provedores de dados esportivos ao vivo com eventos timestamped e odds executáveis.
- [ ] Validar snapshots nos marcos, ausência de leakage, calibração, validação temporal e paper trading.

A integração com provedores live permanece uma etapa independente. Nenhuma atividade dessa integração foi iniciada nesta auditoria.


## 9. Fase 2 — integração de dados live (atualização 2026-12-21)

### 9.1 Auditoria e provedor candidato
- [x] Auditoria do motor v1.0 e confirmação de que ele analisa snapshots, não coleta dados live.
- [x] Comparação documental de TotalCorner, 5DollarFootballAPI, API-Football, Betfair Historical Data e Sportradar.
- [x] 5DollarFootballAPI selecionada como primeiro candidato de POC por oferecer conta gratuita sem cartão, dados de eventos/estatísticas/odds e documentação pública de qualidade/latência. A seleção é provisória até autenticação e teste de cobertura real.
- [ ] Validar feed com chamada autenticada e partidas em curso.

### 9.2 Componentes publicados na raiz do repositório
- [x] Contratos provider-neutral e adaptador HTTP read-only 5DollarFootballAPI.
- [x] Persistência JSONL append-only para snapshots e eventos.
- [x] Ledger append-only de revisões/retrações por provedor e ID de evento.
- [x] Avaliador A/B/C que exige timestamps timezone-aware e aplica `snapshot < evento <= fim_da_janela`.
- [x] Eventos minute-only excluídos de contagem pós-marco, sem inferência de segundos.
- [x] Testes unitários locais: 5 testes do motor v1.0 + 5 testes do adaptador/armazenamento + 5 testes de integridade temporal = 15 aprovados na execução local do pacote de trabalho. Uma execução isolada do conjunto de integração da raiz também aprovou 10 testes.
- [x] Workflow atualizado para executar separadamente a suíte v1.0 e a suíte de integração na raiz.
- [x] Documentação de auditoria atualizada.

### 9.3 Commits da integração
- `d872e229b9647fe902471f416abe0ed56f5ef424` — adaptador inicial e auditoria de provedores.
- `17bbebfaafe062a364a471f375e1fa46f9c228f0` — avaliador temporal pós-snapshot.
- `0870679ef028972ce514f7030c67fa6f87293f21` — ledger de revisões/retrações.
- `d9cb9a77141a970c8eca5f7aef3fb48b2c853a6d` — testes de integridade de eventos.
- `675f192d6ff920ab4def23e3caba5d5bb3feb1f6` — exportação dos utilitários.
- `ca8bcab32ac083d42018a78c2b68a74076e27146` — documentação técnica atualizada.
- `4ef0f993e6a90f81abc6f5fc6e510cae5191c5f6` — workflow com duas suítes.

### 9.4 Limites e bloqueios reais
- A chave `TRADER_NO_LIVE_5DOLLAR_API_KEY` ainda não está disponível; nenhuma chamada autenticada foi executada e nenhum dado real foi recebido.
- O exemplo de evento documentado pelo provedor fornece minuto inteiro, não timestamp individual com segundos. Até prova em payload autenticado, eventos desse tipo não podem liquidar resultados estritamente pós-30'/78'.
- O CI do GitHub foi consultado para o commit do workflow, mas a API retornou zero execuções e nenhum status; portanto CI remoto permanece **não confirmado**. Os testes locais foram executados separadamente e passaram.
- Ainda não há polling, snapshots automáticos nos marcos, mapeamento confirmado de retrações do provedor ou auditoria da cobertura da competição-alvo.
- O motor científico e suas regras não foram alterados.

### 9.5 Próxima sequência automática
1. Obter credencial de API e executar requisição live autenticada.
2. Inspecionar payload real sanitizado e confirmar cobertura, IDs, relógio, timestamps e revisões.
3. Corrigir o adaptador com base no payload real e adicionar fixture sanitizada reproduzível.
4. Implementar polling limitado à cota, persistência e captura auditável dos snapshots 30'/78'.
5. Confirmar CI remoto e iniciar validação em partidas observadas sem execução de apostas.

- [x] Preparado script seguro `scripts/check_live_feed.py` e workflow manual `.github/workflows/live-feed-smoke.yml`. Após configurar o secret de repositório `TRADER_NO_LIVE_5DOLLAR_API_KEY`, o workflow pode ser executado em GitHub Actions (workflow_dispatch). Ele reporta apenas contagem de fixtures e presença de campos; nunca imprime chave nem payload bruto.
- [ ] Executar o workflow autenticado após o usuário criar/configurar o secret.



## 10. Estado consolidado após Fase 3 — auditoria estrutural (2026-12-21)

Esta seção prevalece sobre checklists históricos anteriores quando houver divergência de status. As seções anteriores foram preservadas como registro cronológico, não apagadas.

- A integração autenticada básica com 5DollarFootballAPI foi comprovada em run 50714816742: duas respostas HTTP 200, duas fixtures agendadas, zero live e zero eventos. A antiga frase de que a chave ainda não estava disponível está superada por essa evidência.
- O workflow de testes executou com sucesso as suítes do pacote fundador e da raiz. Execução confirmada: run 50715216205 (commit b7cd0bf); o CI segue configurado para push e pull_request.
- Fase 3: scripts/observe_live.py, workflow .github/workflows/phase3-live-observation.yml e testes do observador foram publicados. O agendamento está ativo a cada seis horas; a primeira sessão run 50715216228 permanece em andamento nesta atualização. Não há artefato de observação concluído a registrar ainda.
- A evidência real continua insuficiente para validar eventos live, timestamp individual, segundos, acréscimos, retrações e reconstrução exata dos marcos 30:00/78:00.
- A raiz agora tem .gitignore para caches, ambientes, arquivos .env, chaves locais, logs e saída local de observação. Os artefatos do Actions são externos à árvore Git.
- README raiz atualizado para refletir a estrutura e o estado efetivo da integração.
- Pacote fundador em release/TRADER_NO_LIVE_RELEASE_V1.0/ preservado; não houve alteração de motor ou metodologia.

Pendências: concluir e auditar artefato real da sessão live; comprovar timestamp por evento e semântica de acréscimos/retrações; validar cobertura/paginação real e cotas; executar verificação externa de histórico completo e Secret Scanning nativo do GitHub. A busca textual e inspeção dos diffs recentes não encontrou credenciais, mas não substitui o Secret Scanning do provedor nem prova ausência em todo o histórico remoto.


## 11. Integração Gemini e leitura por imagens — atualização 2026-12-21

### Implementado no repositório
- Backend Cloudflare Worker migrado da OpenAI para Gemini API em `/api/chat` e `/api/analyze-prints`.
- Secret `GEMINI_API_KEY` armazenado no GitHub Actions e transferido ao Cloudflare Worker pelo workflow. O valor não é versionado nem exposto nos logs.
- Corrigido o workflow para fornecer também `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` à etapa `wrangler secret put`.
- Criado endpoint `POST /api/identify-list` para extração de competição, equipes, data e horário de prints de listas. A resposta é candidata e exige confirmação humana.
- Painel atualizado para enviar prints da lista diretamente ao endpoint Gemini; o caminho não depende do Cloudinary.
- Painel de análise ao vivo envia imagens diretamente ao endpoint `/api/analyze-prints`.
- Modelo configurado em `backend/chat/wrangler.toml`: `gemini-3.7-flash`.

### Evidência técnica observada
- Run 50869897597 — deploy Worker e configuração do secret Gemini: sucesso.
- Run 50869897581 — validação do backend: sucesso.
- Run 50869897508 — testes de projeto: sucesso.
- Run 50869933792 — nova publicação com smoke test funcional de chat Gemini e validação de rota de lista: em execução na última consulta.
- A conclusão do deploy não equivale à validação da qualidade de OCR em prints reais. Ainda é necessário teste humano com imagens reais no painel.
- O endpoint legado `/api/match-prints` e a integração Cloudinary permanecem no código, mas não são o caminho dos dois fluxos de leitura direta.

### Pendências e limites
- Testar no navegador móvel um print real de lista e um print real de estatísticas ao vivo.
- Avaliar precisão de extração, campos ausentes, nomes parecidos, datas e horários; corrigir prompt/UX com base em evidência.
- A lista extraída ainda é exibida como texto bruto; não há grade estruturada, botão de confirmação por partida nem persistência em lista monitorada.
- Não há monitoramento automático de jogos oriundo da lista de prints nem alertas Telegram conectados a esse fluxo.
- O chat e as imagens estão sujeitos às cotas, limites e disponibilidade do plano Gemini AI Studio; não prometer uso ilimitado.
- Reforçar autenticação do operador, proteção contra abuso e limites de consumo. CORS e rate limit por IP não equivalem a autenticação.
- Rever o modelo antes da data de desativação publicada pelo Google.
- Preservar metodologia V1.0 e estado OBSERVAR. Nenhuma regra, limiar ou operação automática foi alterada.


### Retificação da validação funcional — 2026-12-21
- Run 50869933792 publicou o Worker e transferiu o secret com sucesso, mas o smoke test funcional recebeu `chat_not_configured`. O teste detectou que a chave ainda não estava disponível para o runtime no momento da chamada.
- Workflow corrigido para gravar `GEMINI_API_KEY` antes de executar `wrangler deploy`.
- Run 50870207486 foi iniciado com a ordem corrigida; a execução foi interrompida/cancelada durante a etapa de smoke test quando commits posteriores atualizaram o timeout.
- Foi adicionado timeout de 25 segundos à chamada externa Gemini e timeout de 40 segundos ao smoke test HTTP.
- Run 50870468185 (workflow Worker run #15) está pendente na última consulta. O resultado funcional da conversa Gemini permanece **não confirmado** até conclusão desse run.
- A interface GitHub Pages foi publicada com sucesso em run 50870041854; testes de projeto também passaram em run 50870041869 e 50870467992.
