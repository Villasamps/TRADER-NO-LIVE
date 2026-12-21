# Pesquisa técnica — Fase 5: consulta rápida, monitoramento e alertas Telegram

**Data da pesquisa:** 2026-12-21  
**Projeto:** TRADER NO LIVE  
**Metodologia:** V1.0 preservada; estado operacional OBSERVAR  
**Status:** pesquisa e arquitetura recomendada; nenhuma assinatura ou credencial contratada/configurada nesta etapa.

## 1. Objetivo funcional confirmado

O sistema terá dois modos independentes:

1. **Consulta pontual e rápida:** o operador envia um print/partida e uma pergunta objetiva (ex.: possibilidade de mais um gol ou de dois escanteios em determinada janela). O sistema identifica o jogo, recupera estatísticas e eventos atuais em fontes externas, verifica a qualidade/atualidade dos dados e devolve uma resposta curta: FAVORÁVEL, DESFAVORÁVEL ou INCONCLUSIVA, com justificativa objetiva e fontes. A resposta não é promessa de resultado nem ordem automática de aposta.
2. **Monitoramento diário:** o operador envia uma lista de jogos (exemplo: 30 partidas). O sistema acompanha apenas essa lista, coleta os indicadores definidos, avalia janelas/condições e envia alerta pelo Telegram quando todos os critérios necessários forem observados.

O relógio sozinho nunca dispara alerta. Gols e escanteios são avaliados em mercados/condições separados, com a combinação A/B/C preservada quando aplicável.

## 2. Fornecedores de dados ao vivo investigados

### 2.1 TotalCorner — candidato principal para POC de escanteios + gols

Documentação oficial: https://www.totalcorner.com/page/api  
API de estatísticas ao vivo: https://www.totalcorner.com/pt/page/football-corner-inplay-api  
API de odds históricas: https://www.totalcorner.com/page/historical-football-odds-api

Capacidades publicadas:
- Lista de partidas em andamento e fixtures do dia.
- Estatísticas in-play: ataques, ataques perigosos, chutes no alvo/fora, posse e xG Bet365 quando disponível.
- Contagem de escanteios, gols, cartões e eventos de gol/escanteio.
- Odds ao vivo e histórico de movimentação de odds, incluindo linhas de gols e escanteios.
- Cobertura declarada de 1.700+ ligas/copas e histórico desde 2014.

Amostra/documentação de eventos usa objetos com tipo, equipe e minuto (por exemplo, `{"tp":"c","h":"h","t":"72"}`). Isso **não comprova timestamp individual em segundos nem UTC**. Portanto:
- É candidato forte para detectar mudanças de placar/contagem e gerar sinais operacionais por minuto.
- Antes de habilitar liquidação científica estrita de janelas, precisamos validar os campos reais e sua granularidade.
- O sistema deve gravar separadamente `source_event_time` (quando fornecido) e `received_at_utc` (quando nosso coletor recebeu o snapshot). Nunca converter horário de recebimento em horário do evento.

Acesso/preço publicado na página consultada:
- Chave de teste: 30 requisições, válida por 24 horas.
- VIP: €19 no primeiro mês e €26/mês depois; alternativa de €12 por 7 dias ou €28 por 30 dias.
- Limite padrão publicado: 30 requisições/minuto; API Boost eleva para 60 req/min mediante custo adicional.

**Risco:** plano de produção é pago. O trial serve para validar estrutura e cobertura, não para monitoramento diário contínuo. A taxa de atualização/latência efetiva precisa ser medida em partidas reais.

### 2.2 Sportmonks — alternativa estruturada e boa para comparação

Plano gratuito oficial: https://www.sportmonks.com/football-api/free-plan/  
Live scores: https://www.sportmonks.com/football-api/solutions/livescore-api/  
Documentação Livescores: https://docs.sportmonks.com/v3/endpoints-and-entities/endpoints/livescores

Capacidades publicadas:
- Livescores, eventos e estatísticas, incluindo escanteios, chutes e posse, conforme cobertura da competição.
- Endpoint de in-play com possibilidade de retornar partidas em andamento em uma chamada.
- Endpoint de últimas partidas atualizadas.
- Plano gratuito permanente: quatro ligas, 180 requisições/hora, sem cartão.
- Starter publicado: €29/mês, cinco ligas escolhidas e 2.000 requisições/hora.

**Avaliação:** muito útil para uma POC gratuita em ligas incluídas no plano, mas quatro ligas (duas fixas e duas rotativas) não cobrem uma lista diária ampla e diversificada. O plano Starter cobre cinco ligas, ainda insuficiente se a lista do operador vier de muitas competições.

### 2.3 API-Football / API-Sports — alternativa econômica para protótipo

Site e preços: https://www.api-football.com/pricing  
Documentação estatísticas: https://www.api-football.com/documentation-v3

Capacidades publicadas:
- Livescores e eventos com atualização anunciada a cada 15 segundos.
- Estatísticas por partida: chutes no gol/fora, total de chutes, bloqueios, escanteios, posse, entre outras.
- Documentação recomenda consulta de estatísticas a cada minuto para partidas em andamento.
- Plano gratuito publicado: 100 requisições/dia.
- Plano Pro listado em página consultada: US$16/mês e 7.500 requisições/dia; conferir preço final no checkout antes de contratar, pois páginas promocionais/idiomas podem divergir.

**Avaliação:** cobertura e variedade de endpoints são interessantes, mas 100 chamadas/dia não sustentam monitoramento de 30 jogos em cadência frequente. Pode servir para testar consultas pontuais e validar mapeamento, não como motor gratuito contínuo.

### 2.4 5DollarFootballAPI — integração existente, não aprovada como fonte única

O repositório já contém adaptador read-only e secret configurável para 5DollarFootballAPI. A execução autenticada anterior provou HTTP 200 para fixtures agendadas, mas não comprovou cobertura live, granularidade temporal individual em segundos/UTC, nem disponibilidade consistente de estatísticas de escanteios/chutes para as competições pretendidas.

**Avaliação:** manter como fonte secundária/experimento e revalidar com partidas realmente ao vivo. Não declarar cobertura operacional antes de obter amostra live representativa.

### 2.5 TheStatsAPI — alternativa comercial a avaliar em fase posterior

Página: https://football-data.co.uk/thestatsapi.php

A página anuncia live scores, estatísticas, odds in-play (incluindo mercados de cantos), eventos e shotmaps; assinatura anunciada a partir de £39/mês, com trial de 7 dias. O custo inicial é maior que as opções acima. Manter na lista de fornecedores para comparação caso os testes de latência/cobertura dos candidatos mais baratos falhem.

## 3. Hospedagem e processamento

### Recomendação: Cloudflare Workers + D1, com Telegram Bot API

Workers pricing/limits: https://developers.cloudflare.com/workers/platform/pricing/  
Workers limits: https://developers.cloudflare.com/workers/platform/limits/  
Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/  
D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/

Plano gratuito publicado:
- Workers: 100.000 requests/dia; 10 ms CPU por invocação no plano Free; até cinco Cron Triggers por conta.
- D1: 5 milhões de linhas lidas/dia, 100 mil linhas escritas/dia e 5 GB de armazenamento total no plano Free.
- Cron Triggers permitem execução agendada e chamadas a APIs externas.

Plano pago Workers Standard: mínimo de US$5/mês por conta, com franquias maiores. Não contratar agora.

**Arquitetura proposta:**
1. GitHub Pages continua hospedando a interface estática.
2. Cloudflare Worker recebe lista de partidas, executa consultas agendadas e fornece API para o painel.
3. Cloudflare D1 guarda jogos monitorados, snapshots, eventos normalizados, alertas e histórico de auditoria.
4. Adaptadores isolam cada fornecedor (TotalCorner, Sportmonks, API-Football e 5Dollar) para permitir troca sem reescrever o motor.
5. Motor de regras avalia critérios congelados e produz alertas explicáveis.
6. Worker envia mensagens ao Telegram Bot API.
7. A interface do painel consulta o backend e exibe estado, última coleta, idade do dado, fonte e alertas.

**Observação de operação:** Cron não é streaming. A cadência precisa ser escolhida e medida; execução agendada pode sofrer atraso. O painel deve mostrar a hora da última coleta e marcar dado atrasado. Não prometer “tempo real” sem medir latência ponta a ponta.

## 4. Telegram

Documentação oficial: https://core.telegram.org/bots/api  
FAQ/limites: https://core.telegram.org/bots/faq

A Bot API permite envio de mensagens via HTTPS. O bot pode enviar alertas diretamente ao chat do operador. Limites publicados incluem evitar mais de uma mensagem por segundo no mesmo chat; para este projeto, alertas individuais e deduplicados ficam muito abaixo desse limite.

Preparação necessária quando a fase de implantação começar:
- Criar bot com BotFather.
- Guardar o token como secret no backend (nunca no GitHub, HTML ou conversa).
- Obter/autorizar o chat_id do operador por fluxo de pareamento.
- Enviar mensagem de teste.
- Implementar deduplicação, cooldown e comandos mínimos (/status, /lista, /pausar, /retomar).
- Validar que o bot só envia mensagens ao chat autorizado.

Telegram não cobra pelo uso normal da Bot API para esse volume; recursos de paid broadcasts são irrelevantes para um único operador.

## 5. Dimensionamento inicial — lista de 30 partidas

A estratégia não deve fazer uma chamada individual por partida a cada ciclo se o fornecedor oferece endpoint agregado de partidas in-play.

- Preferência: uma chamada agregada por ciclo para recuperar os jogos live, filtrar os 30 IDs e persistir snapshots.
- Complementar: buscar detalhes/estatísticas de uma partida somente quando ela entra na janela de observação ou apresenta sinal preliminar.
- Cadência inicial para teste: 60 segundos; reduzir para 30 segundos apenas se a fonte, o plano e a latência observada justificarem.
- Com uma chamada agregada por minuto: cerca de 60 chamadas/hora. Com uma chamada a cada 30 segundos: cerca de 120 chamadas/hora. Isso cabe no limite publicado de 30 req/min do TotalCorner e no teto de 180 req/hora do Sportmonks Free, mas o plano Sportmonks ainda limita as competições.
- A carga real deve incluir consultas de detalhes, retries e falhas; aplicar cache, backoff e limites rígidos.
- API-Football Free (100 req/dia) não é suficiente para 30 partidas acompanhadas ao longo do dia.

Esses cálculos são estimativas de arquitetura, não resultados de teste de desempenho.

## 6. Fluxos de operação

### A. Consulta pontual
1. Receber imagem e pergunta objetiva.
2. Identificar partida, competição, placar e minuto; se algum dado essencial estiver ilegível, marcar como ausente.
3. Resolver o ID da partida na fonte e coletar estatísticas/eventos/odds atuais.
4. Comparar o snapshot com a pergunta e com a janela solicitada.
5. Consultar segunda fonte quando disponível para corroborar dados críticos.
6. Responder de forma compacta:
   - **FAVORÁVEL / DESFAVORÁVEL / INCONCLUSIVA**
   - mercado/objetivo analisado;
   - dois ou três fundamentos objetivos;
   - horário da coleta e fontes;
   - ressalva explícita se houver dado ausente/atrasado.
7. Não inventar probabilidade, timestamp ou evento; não apresentar “OK” quando só há dados insuficientes.

### B. Monitoramento diário e Telegram
1. Receber lista diária em texto/CSV ou formulário; imagem pode ser usada como entrada assistida, mas deve ser confirmada quando houver ambiguidade de nomes.
2. Resolver equipes, competição, horário e ID do fornecedor; apresentar conflitos antes de monitorar.
3. Acompanhar somente partidas aceitas pelo operador.
4. Coletar snapshots/eventos e calcular indicadores.
5. Aplicar regras independentes para gols, escanteios e combinações; tempo é condição de elegibilidade, não gatilho isolado.
6. Disparar alerta apenas quando critérios configurados forem satisfeitos e os dados estiverem dentro do limite de idade.
7. Deduplicar alertas e registrar motivo, fonte, valores, horário de recebimento e estado do dado.
8. Enviar resumo final e manter histórico para auditoria.

## 7. Critérios de aceitação antes de uso operacional

- Cobertura comprovada das competições que aparecem na lista real do operador.
- Estatísticas necessárias disponíveis por partida: escanteios, chutes no alvo, chutes totais, posse/pressão quando disponíveis, placar, minuto e eventos de gol.
- Medição de latência: horário do evento (se fornecido), horário de coleta e horário do Telegram.
- Política explícita para minuto inteiro, atraso, revisão e retração de evento.
- Alertas testados em modo sombra (não enviados como sinal operacional) e depois em paper monitoring.
- Taxa de alertas duplicados, dados ausentes e falhas registrada.
- Nenhum alerta automático de aposta; estado continua OBSERVAR.
- Testes de segurança: segredos fora do repositório, autorização do chat Telegram, quotas e rate limits.
- Prova de ponta a ponta: lista recebida → jogo identificado → snapshot real → regra acionada → Telegram recebido → registro no histórico.

## 8. Recomendação final

**Arquitetura preferida para a primeira prova de conceito:**
- Dados: TotalCorner como candidato principal, devido à combinação publicada de live corners, goals, shots, attacks, odds e histórico.
- Validação cruzada: Sportmonks Free nas ligas disponíveis e/ou API-Football para consultas de comparação limitadas.
- Backend/hospedagem: Cloudflare Workers + D1 no plano gratuito para protótipo, sujeito aos limites e à cadência testada.
- Alertas: Telegram Bot API gratuito.
- Interface: painel GitHub Pages já publicado.
- Fonte existente: manter 5Dollar como adaptador secundário até validar live coverage.

**Decisão financeira:** não comprar plano agora. Primeiro usar os trials/gratuitos para validar cobertura, schema, latência, taxa de atualização e qualidade. Se TotalCorner for aprovado, testar um passe de 7 dias (€12) antes de assumir mensalidade (€19 primeiro mês, depois €26/mês, conforme preço publicado na data da pesquisa). Se a cobertura não atender às ligas da lista diária, comparar Sportmonks Starter (€29/mês) e demais fornecedores.

**Decisão metodológica:** a pesquisa de fornecedores não altera os critérios científicos V1.0. Minuto inteiro pode sustentar alerta operacional aproximado, mas não substitui timestamp absoluto individual quando a análise exigir liquidação temporal estrita. Nenhuma probabilidade ou vantagem financeira será declarada sem validação fora da amostra.

## 9. Fontes oficiais consultadas

- TotalCorner API: https://www.totalcorner.com/page/api
- TotalCorner live corners/stats: https://www.totalcorner.com/pt/page/football-corner-inplay-api
- TotalCorner odds history: https://www.totalcorner.com/page/historical-football-odds-api
- Sportmonks free plan: https://www.sportmonks.com/football-api/free-plan/
- Sportmonks live scores: https://www.sportmonks.com/football-api/solutions/livescore-api/
- Sportmonks livescores docs: https://docs.sportmonks.com/v3/endpoints-and-entities/endpoints/livescores
- API-Football pricing: https://www.api-football.com/pricing
- API-Football stats docs: https://www.api-football.com/documentation-v3
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Telegram Bot API: https://core.telegram.org/bots/api
- Telegram Bot FAQ: https://core.telegram.org/bots/faq
- TheStatsAPI: https://football-data.co.uk/thestatsapi.php
