# Backend — TRADER NO LIVE

Cloudflare Worker para conversação e leitura multimodal de imagens usando a Gemini API.

## Endpoints implementados

- `POST /api/chat`: recebe o histórico de mensagens e encaminha à Gemini API.
- `POST /api/analyze-prints`: lê de 1 a 8 prints de uma partida ao vivo e extrai somente estatísticas visíveis (placar, minuto, escanteios, chutes, posse e campos presentes). Campos ausentes/ilegíveis devem permanecer nulos ou ser listados como incertos.
- `POST /api/identify-list`: lê de 1 a 8 prints de listas de jogos e extrai competição, mandante, visitante, data e horário. A saída é apenas uma lista candidata; a confirmação humana continua obrigatória antes de qualquer monitoramento.
- `POST /api/match-prints`: endpoint legado de armazenamento privado Cloudinary. Não é necessário para os dois fluxos de leitura direta via Gemini e não deve ser usado como se já fizesse OCR.

## Configuração

O workflow `.github/workflows/deploy-chat-worker.yml` publica o Worker e transfere o segredo `GEMINI_API_KEY` do GitHub Actions para o Cloudflare usando as credenciais `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

Secrets exigidos no repositório GitHub:
- `GEMINI_API_KEY`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Não colocar valores de secrets no código, arquivos públicos, prints ou mensagens. A chave Gemini deve permanecer como Secret.

Modelo configurado: `gemini-3.7-flash` em `wrangler.toml`. O modelo aceita texto e imagem na API GenerateContent; confirme limites e disponibilidade do plano gratuito no AI Studio.

## Limites e segurança

- Os endpoints de imagem aceitam PNG, JPEG e WebP, até 8 MB por imagem, máximo de 8 imagens e 25 MB por lote.
- O backend valida a assinatura real do arquivo, não confia apenas na extensão.
- CORS restringe a origem do painel publicado; CORS não substitui autenticação.
- Rate limit atual do Worker: 10 requisições por minuto por chave de cliente, compartilhado pela binding configurada.
- A API não deve inventar campos ausentes. Saídas precisam de revisão humana.
- A interface ainda não confirma partidas nem inicia monitoramento automaticamente.
- A chave Gemini é enviada ao provedor apenas pelo backend; nunca deve estar no JavaScript do navegador.

## Pendências

- Teste real com print de lista e print de jogo ao vivo em dispositivo móvel.
- Conferir a precisão da leitura em imagens reais e adicionar fixtures de teste sem dados pessoais.
- Implementar tela para revisar/confirmar partidas extraídas e só então criar lista monitorada.
- Implementar persistência/histórico de listas e integração com alertas Telegram.
- Definir retenção e expurgo de dados, autenticação do operador e limites de consumo antes de uso público amplo.
