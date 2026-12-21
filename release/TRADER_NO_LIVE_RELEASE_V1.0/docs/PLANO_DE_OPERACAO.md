# Plano de operação assistida — v1.0

## Antes da partida
- Confirmar competição, partida, equipes e IDs canônicos.
- Registrar odds pré-jogo 1X2 e timestamp/fonte.
- Registrar classificação e jogos disputados, mantendo-a separada do mercado.
- Confirmar escalações, ausências e contexto competitivo.

## No marco 30'
- Capturar placar, cartões e substituições.
- Capturar métricas recentes com janela explícita (idealmente últimos 10–15 min), não apenas acumulados.
- Identificar estado do favorito e sinais de pressão.
- Guardar snapshot e hash antes de qualquer decisão.

## No marco 78'
- Repetir o snapshot, com ênfase na intensidade dos últimos 10–15 min.
- Confirmar tempo restante e acréscimos esperados, sem assumir duração fixa.
- Verificar se a pressão está gerando cruzamentos, bloqueios, finalizações e corners.
- Distinguir jogo quente de volume acumulado antigo com jogo esfriado.

## Decisão
Na v1.0, o sistema apenas classifica e recomenda observar. Não há entrada automática. Qualquer decisão de paper trading deve registrar mercado, linha, odd executável, probabilidade estimada, stake hipotética, comissão, slippage e motivo.

## Encerramento
Após o apito, calcular A, B e C apenas com eventos pós-marco timestamped. Auditar previsões originais e nunca substituir retroativamente uma previsão.