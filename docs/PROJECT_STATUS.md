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
