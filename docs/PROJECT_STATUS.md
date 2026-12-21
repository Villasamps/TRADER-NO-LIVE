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
