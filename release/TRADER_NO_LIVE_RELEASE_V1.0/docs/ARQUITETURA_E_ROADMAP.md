# Arquitetura e roadmap

## Camadas
1. Ingestão: fixtures, odds pré-jogo, live scores, eventos timestamped, estatísticas, escalações e cartões.
2. Canonicalização: IDs de competição/equipe/partida, timezone, alias, deduplicação, proveniência.
3. Estado ao vivo: snapshot por partida/minuto, placar, favorito, cartões e métricas em janelas móveis.
4. Motor: regras transparentes v1; posteriormente modelos calibrados e validados fora da amostra.
5. Registro: previsões imutáveis, odds, timestamps, decisão, abstenção, resultado e custos.
6. Auditoria: calibração, Brier/log loss, ROI líquido, drawdown, cobertura, estabilidade por liga e janela.
7. Interface: painel de jogos, alertas e ficha de decisão.

## Roadmap prioritário
- P0: confirmar repositório correto e versionar este pacote sem sobrescrever projeto distinto.
- P1: validar ingestão live e esquema de eventos corners com minuto/segundo.
- P2: ligar odds 1X2 pré-jogo por ID canônico; medir divergência mercado/tabela.
- P3: construir dataset de snapshots aos 30', 78' e 85', sem leakage.
- P4: testar A, B e C separadamente, com intervalos de confiança e validação temporal.
- P5: modelar probabilidade e comparar com odds in-play executáveis.
- P6: paper trading por amostra predefinida; só depois avaliar operação real.

## Critérios mínimos de liberação
- Testes unitários e integração passando.
- Fonte e cobertura de cada campo visíveis.
- Nenhum zero imputado para dado ausente.
- Previsão persistida antes do resultado.
- Odds executáveis, comissão e slippage incorporados.
- Limites de exposição e kill switch definidos.