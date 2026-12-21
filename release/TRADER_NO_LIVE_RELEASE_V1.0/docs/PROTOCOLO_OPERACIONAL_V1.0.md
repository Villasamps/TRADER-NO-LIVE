# Protocolo operacional — TRADER NO LIVE v1.0

## 1. Hipótese central
Quando o favorito pré-jogo está em desvantagem, pode aumentar a iniciativa ofensiva para buscar recuperação. O adversário pode baixar o bloco e proteger a vantagem. Isso é uma hipótese comportamental para investigação, não garantia de corners ou gols. Separar **motivação para atacar** de **capacidade de produzir eventos**.

## 2. Identificação do favorito
1. Usar odds pré-jogo 1X2: menor odd entre mandante e visitante define favorito.
2. Tabela é indicador independente de força.
3. Se tabela e mercado apontarem equipes diferentes, registrar divergência; não forçar consenso.
4. Se odds ausentes/iguais, favorito fica indefinido.

## 3. Estados do placar
Classificar o favorito como perdendo, empatando ou vencendo. Analisar separadamente. Jogos empatados em que ambos precisam vencer podem constituir cenário de pressão bilateral.

## 4. Marcos
- 30': fotografar estado e iniciar observação do restante do 1T.
- 78': fotografar estado e iniciar observação da janela final.
- Eventos anteriores ao marco são contexto; não contam como resultado pós-marco.
- Janela 85–90+ pode ser analisada separadamente, sem misturar com o marco 78.

## 5. Desfechos independentes
- A: 2 ou mais escanteios adicionais após o marco.
- B: 1 ou mais gols adicionais após o marco.
- C: A e B na mesma janela.
- Estimar C diretamente; não calcular como P(A) × P(B) sem teste de independência.

## 6. Evidência de pressão
Observar, preferencialmente em recorte recente: ataques perigosos, finalizações, chutes no alvo, cruzamentos, bloqueios, entradas na área, corners recentes, posse territorial, substituições ofensivas, cartões e comportamento do adversário. Posse isolada não basta. Contagens devem evitar dupla contagem do mesmo lance.

## 7. Contexto obrigatório
Escalação, desfalques, expulsões, lesões, substituições, desgaste, calendário, rotação, objetivo competitivo, mando, força técnica e necessidade de resultado. Um gol pode reduzir urgência ofensiva e alterar a taxa de corners.

## 8. Qualidade de dados
Para validar pós-78, exigir timestamps individuais de corners e gols. Totais de 2T são insuficientes. Registrar faltantes como nulos, nunca como zero. Registrar acréscimos e minuto efetivo conforme fonte.

## 9. Execução e auditoria
Salvar previsão antes do desfecho, dados disponíveis no instante da decisão, odd cotada, horário, mercado, linha, stake hipotética, motivo de entrada/abstenção e resultado liquidado. Nunca reescrever a previsão original; correções ficam em nova versão auditável.

## 10. Gestão
Antes de qualquer operação real: estimar probabilidade, comparar com preço executável, calcular valor esperado após comissão/slippage, definir stake e perda máxima. Odd alta não implica valor. Sem preço, liquidez e regra de liquidação confirmados: não operar.