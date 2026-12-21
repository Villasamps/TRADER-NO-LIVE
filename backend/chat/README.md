# Backend — TRADER NO LIVE

Worker Cloudflare para chat e recebimento privado dos prints via Cloudinary.

## Recursos no código

- `POST /api/chat`: encaminha mensagens à OpenAI Responses API.
- `POST /api/match-prints`: recebe de 1 a 8 imagens PNG/JPEG/WebP, até 8 MB por imagem e 25 MB por lote, valida a assinatura do arquivo e envia ao Cloudinary como asset do tipo `authenticated`.
- O backend retorna IDs dos assets, não URLs públicas. Os arquivos ficam marcados como `received_pending_ocr`.
- **OCR, identificação de partidas e inclusão na lista monitorada ainda não estão implementados.**

## Configuração do Worker

O arquivo `wrangler.toml` não exige R2. Configure os segredos no Cloudflare Worker, nunca no GitHub nem no frontend:

- `CLOUDINARY_CLOUD_NAME`: nome da nuvem (identificado no console como `w6kaxefb`).
- `CLOUDINARY_API_KEY`: chave da API.
- `CLOUDINARY_API_SECRET`: segredo da API.
- `OPENAI_API_KEY`: necessário somente para ativar o chat.

No terminal, no diretório `backend/chat`:

```bash
npm install
npx wrangler secret put CLOUDINARY_CLOUD_NAME
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
npx wrangler deploy
```

Para o chat, configure também `OPENAI_API_KEY` como secret. O API Secret do Cloudinary deve ser inserido diretamente no prompt seguro do comando ou na seção Settings > Variables and Secrets do Worker. Nunca o envie por mensagem ou commit.

Após publicar, configure `dashboard/config.js` com a URL do Worker:

```js
window.TNL_CHAT_API_URL = "";
window.TNL_UPLOAD_API_URL = "https://SEU-WORKER.workers.dev/api/match-prints";
```

## Segurança e limites

- O upload usa assinatura SHA-1 gerada no backend e assets Cloudinary do tipo `authenticated`.
- Credenciais são variáveis secretas do Worker; não devem aparecer no GitHub nem no navegador.
- CORS aceita somente a origem configurada; CORS não é autenticação.
- Upload anônimo é limitado por IP, quantidade, tamanho e validação de assinatura. Antes de uso público amplo, adicionar Turnstile ou autenticação de operador, quotas e alertas de consumo.
- Avaliar política de retenção e expurgo dos prints.
- O endpoint não disponibiliza URL pública para os arquivos.

## Estado operacional

A integração com Cloudinary está implementada no código. Para funcionar de verdade, ainda é necessário configurar as três credenciais no Worker e publicar o Worker. OCR e identificação automática continuam pendentes.
