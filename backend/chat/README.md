# Backend de chat — TRADER NO LIVE

Backend inicial para conectar a aba Conversação à OpenAI Responses API.

## Deploy (Cloudflare Workers)

1. Criar um Worker no Cloudflare e conectar este diretório, ou publicar com Wrangler.
2. Configurar secrets no Worker:
   - `OPENAI_API_KEY`: chave de API OpenAI (não colocar no GitHub).
   - Opcional: `CHAT_BEARER_TOKEN`: token de acesso do painel.
3. Configurar vars:
   - `ALLOWED_ORIGIN=https://villasamps.github.io`
   - `OPENAI_MODEL=gpt-6.3-astra` (ajustar a um modelo habilitado no projeto de API).
4. Fazer deploy e copiar a URL HTTPS do Worker.
5. Definir no painel a URL do endpoint como `https://SEU-WORKER.workers.dev/api/chat`.
6. Se usar `CHAT_BEARER_TOKEN`, o painel também precisa de um mecanismo seguro para obter esse token. Não embutir um segredo estático em um site público.

## Endpoint

`POST /api/chat`

```json
{
  "messages": [
    {"role":"user","content":"Explique o estado do laboratório."}
  ]
}
```

Resposta: `{"answer":"..."}`.

## Segurança e limites

- A chave OpenAI existe somente como secret no Worker.
- CORS restringe a origem do painel; CORS não é autenticação e não impede clientes HTTP fora do navegador.
- Sem token de usuário, o endpoint é publicamente invocável; antes de liberar publicamente, implementar autenticação real e rate limiting persistente (por exemplo, Durable Objects), quotas e alertas de custo.
- Histórico limitado a 20 mensagens e 6.000 caracteres por mensagem; corpo máximo 32 KB.
- `store:false` é enviado à Responses API. Isso não substitui a revisão das políticas de retenção aplicáveis à conta/API.
- Nenhum acesso a dados live, ferramentas de aposta ou escrita no repositório é concedido ao modelo.
- Não registrar chaves ou conteúdo sensível nos logs.

## Estado

Código-base preparado. Ainda não implantado, pois exige conta Cloudflare, segredo OpenAI e URL do Worker.
