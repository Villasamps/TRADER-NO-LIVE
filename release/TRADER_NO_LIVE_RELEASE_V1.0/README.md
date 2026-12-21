# TRADER NO LIVE — pacote operacional v1.0

**Objetivo:** transformar o protocolo de observação de pressão ofensiva, escanteios e gols em um motor reproduzível, auditável e versionado.

> Esta versão é um núcleo operacional inicial, não um sistema autônomo de apostas nem um modelo probabilístico calibrado. Ela classifica favorito por odds pré-jogo 1X2, identifica divergência com tabela, registra estado do placar e organiza sinais de pressão recentes. Não autoriza entradas automaticamente.

## O que está incluído
- `trader_no_live/engine.py`: motor transparente de análise.
- `src/cli.py`: execução por linha de comando.
- `data/templates/live_match_input.json`: modelo de entrada.
- `tests/`: testes unitários.
- `docs/`: protocolo, arquitetura e limitações.

## Requisitos
Python 3.10 ou superior. O motor usa apenas biblioteca padrão.

## Executar
Na pasta do projeto:

```bash
python src/cli.py data/templates/live_match_input.json
```

Para salvar a saída:

```bash
python src/cli.py data/templates/live_match_input.json --output resultado.json
```

Executar testes:

```bash
python -m unittest discover -s tests -v
```

## Regra de favorito
A equipe com menor odd pré-jogo 1X2 entre mandante e visitante é o favorito. Se as odds não estiverem disponíveis ou forem iguais, o motor não força uma classificação. A posição na tabela é independente. Se a equipe melhor colocada divergir do favorito de mercado, a divergência é registrada.

## Marcos e janelas
- 30': marco de observação do primeiro tempo.
- 78': marco de observação do segundo tempo.
- O que ocorreu antes do marco é contexto. Os resultados de interesse são eventos posteriores ao marco.
- Para medir 2+ escanteios e 1+ gol após 30'/78', são necessários eventos com minuto individual. Totais de 1T/2T não provam eventos após 78'.

## Estados observados
- Favorito perdendo, empatando ou vencendo.
- Pressão recente por ataques perigosos, finalizações e escanteios.
- Expulsões como variável contextual.
- Divergência mercado x tabela.

## Política de decisão
O output permanece `OBSERVAR`; `entry_authorized` é sempre `false` nesta versão. Uma entrada real exige: dados recentes confiáveis, confirmação do contexto/escalações/cartões, odds atuais executáveis, liquidez, regra de liquidação, cálculo de valor esperado e controle de risco. Nenhum limiar de pressão é tratado como validado apenas por hipótese.

## Dados históricos disponíveis no trabalho
A pasta de trabalho anterior contém staging com 39.815 linhas de observações, 27.765 linhas de eventos de gols e uma base estatística candidata de 2.124 partidas. A cobertura não é uniforme. A base contém divisões de corners por tempo em parte dos jogos, mas não timestamps individuais de escanteios. Por isso, não permite validar a hipótese específica de 2+ escanteios após 78'. Odds pré-jogo não tiveram correspondência exata suficiente com a amostra de 1.069 partidas usada em auditoria anterior. Esses limites estão documentados em `docs/ESTADO_DOS_DADOS.md`.

## Próxima integração obrigatória
Conectar uma fonte ao vivo com eventos de escanteio timestamped, placar, cartões, estatísticas recentes e odds in-play. O motor não simula feed ao vivo. O sistema deve guardar payload original, timestamp de recebimento, fonte, identificador de evento e hash para auditoria.

## Segurança e responsabilidade
Uso experimental e informativo. Não há garantia de lucro. Nunca inserir credenciais em arquivos versionados. Não operar dinheiro real com base apenas neste motor v1.0.