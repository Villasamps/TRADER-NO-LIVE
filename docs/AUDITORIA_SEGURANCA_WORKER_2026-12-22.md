# Auditoria de exposição do painel e Worker — 22/12/2026

## Escopo
Revisão estática do frontend publicado em `dashboard/index.html`, `dashboard/config.js`, do Worker TypeScript em `backend/chat/src/index.ts`, do README do backend e do `wrangler.toml`. Não foram feitas chamadas destrutivas nem alterações de configuração em Cloudflare.

## Achados

### SEC-01 — Endpoints de inferência multimodal sem autenticação de operador
**Severidade: alta para endpoint público com custo/quota de IA.**

Os endpoints `POST /api/identify-list` e `POST /api/analyze-prints` aplicam CORS e rate limit por IP, mas não verificam `CHAT_BEARER_TOKEN` nem outra credencial de operador. CORS não é autenticação: clientes não-browser podem forjar o cabeçalho Origin, e uma página comprometida/origin autorizada pode chamar o endpoint. O limite atual reduz abuso, mas não prova que apenas o operador usa a cota de Workers AI.

**Evidência:** no código do Worker, a validação opcional de Bearer aparece somente no caminho `/api/chat`; os dois endpoints de imagem entram no bloco de inferência antes dessa verificação. O README confirma que CORS não substitui autenticação.

**Mitigação recomendada:** proteger o Worker por Cloudflare Access (JWT/cookie validado no Worker) ou por camada autenticada server-side. Não colocar um bearer secreto em `dashboard/config.js`, HTML, localStorage ou código cliente. Manter os endpoints de imagem fora de uso público até a autenticação estar configurada e testada.

### SEC-02 — Chat com autenticação opcional
**Severidade: média/alta.**

`CHAT_BEARER_TOKEN` é opcional. Se não estiver configurado, o endpoint de chat fica acessível a qualquer chamada que passe pela verificação de Origin e pelo rate limit. A configuração efetiva do secret não pode ser lida por esta integração; não presumir que esteja configurado.

**Mitigação recomendada:** exigir Cloudflare Access ou autenticação server-side, confirmar a configuração no painel Cloudflare e testar respostas 401/403 para sessões não autenticadas.

### SEC-03 — Limite por IP não é controle de identidade
O rate limit de 10 chamadas/minuto por chave de cliente limita volume por IP, mas não identifica o operador e pode ser contornado por distribuição de origem. É defesa complementar, não substituto de autenticação.

### SEC-04 — OCR sem persistência ou confirmação estruturada
As rotas retornam extração com status `needs_human_confirmation` ou `needs_human_review`, o que é adequado como staging. Ainda não há tela estruturada de confirmação, persistência de jogos confirmados ou ligação ao observador. Não tratar texto retornado pelo modelo como partida operacional.

## Decisão operacional
- Não publicar token compartilhado no frontend.
- Não ativar alertas, monitoramento ou execução de apostas com base em OCR não confirmado.
- Antes de liberar o Worker para uso público, configurar autenticação real e validar o comportamento com chamadas autenticadas e não autenticadas.
- A integração atual continua em **OBSERVAR**.

## Limites desta auditoria
Esta é uma revisão estática de código e configuração versionada. Não foi possível consultar valores de secrets Cloudflare, políticas Cloudflare Access, logs de consumo, billing, regras WAF ou configuração privada do dashboard. Portanto, não afirma que houve abuso nem que o token está ausente; registra que a proteção não está comprovada e que as rotas multimodais não exigem identidade no código inspecionado.

## Atualização — controle de acesso implementado, ainda não ativado

- SEC-01 e SEC-02: quando `CHAT_BEARER_TOKEN` existe no Worker, todas as rotas `POST` exigem o código antes de ler o corpo ou chamar a IA. A comparação usa hashes de tamanho fixo e as tentativas passam pelo rate limit.
- O código é digitado pelo operador e fica em `sessionStorage`. Não há segredo no repositório nem no frontend.
- **Os achados continuam abertos em produção** até o secret `TNL_ACCESS_CODE` ser criado e o deploy confirmar respostas 401.
- É um código único compartilhado, não identidade individual. Cloudflare Access continua sendo a opção mais forte.
