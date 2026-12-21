# Backend — TRADER NO LIVE

Worker Cloudflare para chat e recebimento privado dos prints de partidas.

## Recursos implementados no código

- `POST /api/chat`: encaminha mensagens à OpenAI Responses API.
- `POST /api/match-prints`: recebe de 1 a 8 imagens PNG/JPEG/WebP, até 8 MB por imagem e 25 MB por lote, valida a assinatura do arquivo e armazena no bucket R2 privado.
- As imagens ficam marcadas como `pending_ocr`. **OCR, identificação de partidas e inclusão na lista monitorada ainda não estão implementados.**

## Preparar o Cloudflare (uma vez)

No diretório `backend/chat`:

1. Instalar dependências: `npm install`.
2. Criar o bucket R2: `npx wrangler r2 bucket create tnl-match-prints`.
3. Configurar `OPENAI_API_KEY` como secret somente se for ativar o chat: `npx wrangler secret put OPENAI_API_KEY`.
4. Conferir `ALLOWED_ORIGIN` em `wrangler.toml` para o domínio efetivo do painel.
5. Publicar: `npx wrangler deploy`.
6. Configurar o endpoint público no arquivo `dashboard/config.js`:
   - `window.TNL_CHAT_API_URL = "https://SEU-WORKER.workers.dev/api/chat"`
   - `window.TNL_UPLOAD_API_URL = "https://SEU-WORKER.workers.dev/api/match-prints"`

O binding R2 definido em `wrangler.toml` exige que o bucket exista antes do deploy. O token OpenAI não é necessário para o upload, apenas para o chat.

## Endpoint de upload

Envie um `multipart/form-data` com um campo `prints` repetido para cada imagem. O endpoint não aceita SVG, GIF, PDF ou arquivos que não tenham assinatura PNG/JPEG/WebP válida.

Resposta de sucesso: HTTP 201 com IDs dos objetos, nomes, tamanhos e estado `received_pending_ocr`. Os objetos não têm URL pública; permanecem privados no R2.

## Segurança e limites

- CORS aceita apenas a origem configurada; CORS não é autenticação.
- Upload é anônimo para permitir uso pelo painel público, mas limitado por IP pelo binding de rate limit, tamanho, quantidade e validação de assinatura.
- Não existe URL pública para ler os arquivos. Próxima etapa deve criar fluxo autenticado de revisão/OCR e política de retenção/expurgo.
- Antes de uso público amplo, adicionar Turnstile ou autenticação de operador, rate limit persistente, quotas e alertas de custo.
- A chave OpenAI existe somente como secret no Worker.
- O código envia `store:false` à Responses API; isso não substitui a revisão das políticas de retenção aplicáveis à conta/API.

## Estado operacional

O código de recebimento e armazenamento foi preparado. A função só estará ativa após criar o bucket R2 e publicar o Worker. OCR e identificação automática continuam pendentes.
