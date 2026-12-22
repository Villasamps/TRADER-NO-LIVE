# Backend — TRADER NO LIVE

Cloudflare Worker para conversação e leitura multimodal de imagens usando Cloudflare Workers AI (modelo Gemma 4 26B A4B).

## Endpoints implementados

- `POST /api/chat`: recebe o histórico de mensagens e encaminha ao modelo Gemma 4 hospedado no Cloudflare Workers AI.
- `POST /api/analyze-prints`: lê de 1 a 8 prints de uma partida ao vivo e extrai somente estatísticas visíveis (placar, minuto, escanteios, chutes, posse e campos presentes). Campos ausentes/ilegíveis devem permanecer nulos ou ser listados como incertos.
- `POST /api/identify-list`: lê de 1 a 8 prints de listas de jogos e extrai competição, mandante, visitante, data e horário. A saída é apenas uma lista candidata; a confirmação humana continua obrigatória antes de qualquer monitoramento.
- `POST /api/match-prints`: endpoint legado de armazenamento privado Cloudinary. Não é necessário para os dois fluxos de leitura direta via Cloudflare Workers AI e não deve ser usado como se já fizesse OCR.

## Configuração

O workflow `.github/workflows/deploy-chat-worker.yml` publica o Worker, configura a binding `AI` do Cloudflare Workers AI e remove o segredo Gemini legado do Worker. A integração Git da Cloudflare (Workers Builds) também publica a cada atualização da `main`, a partir da raiz; por isso o `wrangler.toml` não pode voltar para esta pasta. As credenciais de implantação são `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

Secrets exigidos no repositório GitHub:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Secret opcional, recomendado:
- `TNL_ACCESS_CODE`: código de acesso do operador, com 16 caracteres ou mais. O deploy o grava no Worker como `CHAT_BEARER_TOKEN`, e todas as rotas `POST` passam a exigi-lo. O painel pede o código quando recebe 401 e o guarda somente até a aba ser fechada. Para ativar ou trocar: criar/alterar o secret e executar o workflow de deploy. Apagar o secret no GitHub não remove a proteção já gravada no Worker.

`GET /health` informa em `accessCodeRequired` se a proteção está ativa.

Não colocar valores de secrets no código, arquivos públicos, prints ou mensagens. As credenciais Cloudflare continuam como GitHub Secrets.

Modelo configurado: `@cf/google/gemma-4-26b-a4b-it`, via binding `AI` em `wrangler.toml`, na raiz do repositório. O modelo aceita texto e imagens. Workers AI oferece cota gratuita de 10.000 Neurons por dia; o excedente pode exigir plano pago e cobrança.

## Limites e segurança

- Os endpoints de imagem aceitam PNG, JPEG e WebP, até 8 MB por imagem, máximo de 8 imagens e 25 MB por lote.
- O backend valida a assinatura real do arquivo, não confia apenas na extensão.
- CORS restringe a origem do painel publicado; CORS não substitui autenticação.
- Rate limit atual do Worker: 10 requisições por minuto por chave de cliente, compartilhado pela binding configurada.
- A API não deve inventar campos ausentes. Saídas precisam de revisão humana.
- O painel permite corrigir e confirmar cada partida, mas não inicia monitoramento.
- A inferência ocorre pela binding interna `env.AI`; não há chave Gemini nem segredo de provedor de IA no navegador ou no Worker.

## Pendências

- Teste real com print de lista e print de jogo ao vivo em dispositivo móvel.
- Conferir a precisão da leitura em imagens reais e adicionar fixtures de teste sem dados pessoais.
- Ligar a lista confirmada no painel a uma lista monitorada.
- Implementar persistência/histórico de listas e integração com alertas Telegram.
- Definir retenção e expurgo de dados e limites de consumo antes de uso público amplo.
