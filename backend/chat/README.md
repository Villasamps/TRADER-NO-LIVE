# Backend — TRADER NO LIVE

Worker Cloudflare para chat e recebimento privado dos prints via Cloudinary.

## Recursos no código

- `POST /api/chat`: encaminha mensagens à OpenAI Responses API.
- `POST /api/match-prints`: recebe de 1 a 8 imagens PNG/JPEG/WebP, até 8 MB por imagem e 25 MB por lote, valida a assinatura do arquivo e envia ao Cloudinary como asset do tipo `authenticated`.
- O backend retorna IDs dos assets, não URLs públicas. Os arquivos ficam marcados como `received_pending_ocr`.
- **OCR, identificação de partidas e inclusão na lista monitorada ainda não estão implementados.**

## Publicar sem terminal, pelo painel Cloudflare

1. Entre no Cloudflare e abra **Workers & Pages** (menu Compute).
2. Escolha **Create application** e depois a opção para conectar GitHub.
3. Autorize o aplicativo Cloudflare GitHub, se solicitado.
4. Selecione o repositório `Villasamps/TRADER-NO-LIVE`, branch `main`.
5. Configure o **Root directory** como `backend/chat`.
6. Deixe o **Build command** vazio e use o Deploy command padrão `npx wrangler deploy`.
7. Confirme **Save and Deploy**. O nome do Worker deve ser `trader-no-live-chat`, conforme `wrangler.toml`.
8. Depois da publicação, abra o Worker e entre em **Settings > Variables and Secrets**.
9. Adicione como tipo **Secret** as três credenciais:
   - `CLOUDINARY_CLOUD_NAME` = `w6kaxefb`
   - `CLOUDINARY_API_KEY` = chave API exibida em Cloudinary > API Keys
   - `CLOUDINARY_API_SECRET` = segredo API exibido em Cloudinary > API Keys
10. Clique em **Deploy** para aplicar os segredos.

**Nunca envie o API Secret pelo chat, print, e-mail ou GitHub.** Digite-o diretamente no campo secreto do painel Cloudflare. Não é necessário configurar R2 nem informar cartão para o caminho de armazenamento escolhido.

Para ativar também o chat, será necessário adicionar separadamente `OPENAI_API_KEY` como Secret. Isso não é necessário para receber imagens.

## Configuração do painel após o deploy

Copie a URL `workers.dev` mostrada no Worker. Depois, configure `dashboard/config.js` no GitHub:

```js
window.TNL_CHAT_API_URL = "";
window.TNL_UPLOAD_API_URL = "https://SEU-WORKER.workers.dev/api/match-prints";
```

O endpoint de upload deve terminar exatamente em `/api/match-prints`. O domínio permitido pelo Worker já está definido como `https://villasamps.github.io`.

## Configuração via terminal (alternativa)

No diretório `backend/chat`:

```bash
npm install
npx wrangler secret put CLOUDINARY_CLOUD_NAME
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
npx wrangler deploy
```

## Segurança e limites

- O upload usa assinatura SHA-1 gerada no backend e assets Cloudinary do tipo `authenticated`.
- Credenciais são variáveis secretas do Worker; não devem aparecer no GitHub nem no frontend.
- CORS aceita somente a origem configurada; CORS não é autenticação.
- Upload anônimo é limitado por IP, quantidade, tamanho e validação de assinatura. Antes de uso público amplo, adicionar Turnstile ou autenticação de operador, quotas e alertas de consumo.
- Avaliar política de retenção e expurgo dos prints.
- O endpoint não disponibiliza URL pública para os arquivos.

## Estado operacional

A integração com Cloudinary está implementada no código. Para funcionar de verdade, ainda é necessário publicar o Worker, cadastrar os três secrets no painel e configurar a URL do Worker em `dashboard/config.js`. OCR e identificação automática continuam pendentes.
