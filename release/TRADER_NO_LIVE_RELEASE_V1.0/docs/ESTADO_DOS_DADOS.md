# Estado dos dados e conclusões permitidas

## Inventário de trabalho identificado
- Observações de partidas staging: 39.815 linhas, 23 colunas.
- Eventos de gols staging: 27.765 linhas, 16 colunas.
- Base de coorte estatística: 2.124 partidas, 51 colunas.
- Base de eventos de gols tem minuto individual; a base observacional inclui corners FT e divisões 1T/2T para parte dos jogos.

## Resultados exploratórios anteriores (não confundir com o favorito de mercado)
Na análise anterior por estado no intervalo, agregada por equipe-partida e não filtrada por favorito:
- Equipes perdendo no intervalo: média de 2,9519 corners no 2T; P(2+) = 73,69%; P(3+) = 51,63%.
- Empatando: média 2,6298; P(2+) = 67,82%; P(3+) = 46,82%.
- Vencendo: média 2,2093; P(2+) = 60,96%; P(3+) = 37,91%.

Proxy independente baseado em PPG/tabela, N=546 partidas, não identifica favorito por odd:
- Equipe mais forte pelo proxy de tabela e perdendo: N=153; média corners 2T=3,614; P(2+)=81,05%.
- Empatando: N=196; média 2,607; P(2+)=66,84%.
- Vencendo: N=197; média 2,254; P(2+)=60,91%.

## Limitações críticas
1. Esses resultados são por situação no intervalo/equipe, não provam o comportamento do favorito de mercado.
2. Totais 2T não isolam corners após 78'.
3. A base de odds pré-jogo auditada não teve correspondência exata suficiente com a amostra principal para validar a classificação por mercado.
4. A base não dispõe de timestamp individual de corner para testar a janela pós-78.
5. A amostra e a cobertura variam por competição e fornecedor; não tratar como painel completo nem como fonte ao vivo.

## Consequência
A evidência sugere associação entre estar perdendo no intervalo e maior produção de corners no segundo tempo em dados agregados, mas não valida ainda a hipótese central completa: **favorito de mercado perdendo e produzindo 2+ corners após 78'**. Isso exige odds pré-jogo ligadas por ID de partida e feed de eventos de corners timestamped.
