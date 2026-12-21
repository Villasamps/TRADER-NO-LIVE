# Fase 4 — Central operacional e preparação para análises ao vivo

**Data:** 2026-12-21  
**Branch:** main  
**Metodologia:** V1.0 preservada  
**Estado operacional:** OBSERVAR

## 1. Interface publicada no repositório

Foi criada/expandida a interface estática em `dashboard/index.html`, com:
- Painel e atalhos para observação, smoke test, testes, documentação, dados e auditoria.
- Formulário de análise assistida para registrar competição, partida, minuto, placar, escanteios, gols, favorito e estado do favorito.
- Geração e cópia de ficha de observação manual.
- Aba de conversação com histórico local do navegador e cópia do conteúdo.
- Aba de rotinas e histórico com links para GitHub Actions.

O formulário apenas organiza os dados fornecidos pelo operador. Não calcula probabilidades, não liquida janelas e não transforma minuto inteiro em timestamp. A conversa ainda não está conectada a um modelo de IA.

## 2. Tentativa de publicação web

Foi adicionado o workflow `.github/workflows/deploy-dashboard-pages.yml` para publicar a pasta `dashboard/` no GitHub Pages.

Execução observada:
- Run: `50785964402`
- Workflow: `Publish TRADER NO LIVE dashboard`
- Checkout: sucesso.
- Configuração GitHub Pages: falhou.
- Upload/deploy: não executado.

Portanto, o endereço público ainda não pode ser declarado ativo. O repositório está público (confirmado em 2026-12-21) e a conexão possui permissão administrativa sobre o repositório. Apesar disso, a etapa `actions/configure-pages@v5` retornou `Get Pages site failed` / `Not Found`. A seleção de Source = GitHub Actions na interface foi relatada como salva, mas o deploy ainda não foi confirmado.

## 3. Ação necessária para disponibilizar o link

No GitHub:
1. Abrir Settings do repositório.
2. Abrir Pages.
3. Em Build and deployment, selecionar Source = GitHub Actions, se essa opção estiver disponível.
4. Salvar.
5. Abrir Actions > Publish TRADER NO LIVE dashboard > Run workflow.
6. Aguardar os jobs build e deploy terminarem com sucesso.

Endereço esperado após publicação bem-sucedida:
`https://villasamps.github.io/TRADER-NO-LIVE/`

A visibilidade pública já está confirmada; portanto, não é necessário alterar a visibilidade. A integração disponível consegue editar arquivos e consultar execuções, mas não expõe uma operação autorizada para criar/alterar diretamente o site Pages pelas configurações da API. A habilitação automática via `actions/configure-pages` pode exigir um token separado com permissões adequadas; não inserir nem compartilhar tokens no chat. Não declarar o endereço ativo até um run concluir build e deploy com sucesso.

## 4. Próxima fase — análise ao vivo

A Fase 4 deve ser dividida em entregas verificáveis:

### 4.1 Conexão de dados
- Identificar uma fonte com partidas live, eventos e odds.
- Validar cobertura das competições desejadas.
- Confirmar IDs estáveis de partida/evento, timestamps individuais, timezone, revisões e retrações.
- Medir latência, paginação, rate limit e disponibilidade.

### 4.2 Serviço de aplicação
- Criar backend autenticado para servir status, partidas, eventos, odds e artefatos.
- Manter credenciais exclusivamente no servidor.
- Conectar o frontend aos endpoints reais.
- Persistir snapshots e eventos com proveniência e hashes.

### 4.3 Motor de análise ao vivo
- Reconstruir snapshots e janelas 30'/78' sem leakage.
- Calcular A, B e C segundo a metodologia congelada; C estimado diretamente.
- Distinguir observado, ausente, atrasado, revisado e não verificável.
- Mostrar probabilidades apenas após amostra, calibração e validação temporal suficientes.

### 4.4 Chat conectado
- Conectar serviço de IA ao backend, com ferramentas permitidas e contexto metodológico aprovado.
- Exigir fonte/proveniência em respostas baseadas em dados.
- Não fabricar partidas, odds, eventos ou previsões.
- Registrar pergunta, fontes consultadas, resposta e horário.

### 4.5 Critérios de liberação
- Testes automatizados e integração ponta a ponta aprovados.
- Sessões com partidas realmente live e eventos observados.
- Precisão temporal individual validada para os marcos.
- Validação temporal fora da amostra e paper trading antes de qualquer decisão de trading.
- Nenhuma execução automática de apostas nesta fase.


### 4.6 Integração do ChatGPT na aba Conversação — requisito priorizado

**Solicitação do operador:** a aba Conversação do painel deve oferecer uma experiência real de chat com respostas do ChatGPT dentro do próprio TRADER NO LIVE, e não apenas registrar mensagens no armazenamento local do navegador.

**Arquitetura prevista:**
- Manter o frontend estático em `dashboard/`, substituindo o chat local por uma interface que envie mensagens a um backend autenticado.
- O backend deverá chamar a OpenAI **Responses API**, recomendada para novas integrações, e devolver as respostas ao painel.
- A chave da API ficará exclusivamente no servidor/gerenciador de segredos; nunca no HTML, JavaScript entregue ao navegador, repositório ou histórico do chat.
- Implementar contexto de conversa com continuidade entre turnos, limites de tamanho, tratamento de erros, proteção contra abuso e registro mínimo de uso.
- Fornecer ao assistente instruções persistentes do TRADER NO LIVE e acesso controlado aos documentos/metadados aprovados. Acesso a dados live só será habilitado quando a fonte estiver validada.
- O assistente deve citar a proveniência dos dados do laboratório, separar observação, inferência e hipótese, respeitar a metodologia V1.0 congelada e manter o estado OBSERVAR. Não pode inventar eventos, odds, partidas, timestamps ou resultados.
- O chat não terá permissão para executar apostas nem alterar limiares metodológicos.

**Critérios de aceite:**
1. Enviar mensagem pela aba Conversação e receber resposta real da API dentro do painel.
2. Manter contexto de múltiplas mensagens e permitir iniciar nova conversa.
3. Exibir estados de carregamento, erro, repetição segura e limites de uso.
4. Confirmar que nenhuma credencial aparece no código-fonte público ou nas requisições do navegador.
5. Testar respostas contra perguntas de metodologia e casos de dados ausentes, exigindo que o assistente declare quando não há evidência.
6. Documentar custos, limites, retenção e controles de acesso antes de liberar o uso contínuo.

**Dependência externa:** a API da OpenAI usa chave própria e seu consumo é faturado separadamente da assinatura ChatGPT, conforme a documentação oficial. A chave deverá ser criada e cadastrada como segredo no serviço de backend, nunca enviada pelo chat ou commitada no GitHub.

**Estado:** requisito registrado e priorizado; ainda não implementado. O chat atual permanece apenas como registro local até que backend, credencial segura e integração sejam implantados e testados.


### 4.7 Implementação inicial do backend e preparação do frontend — 2026-12-21

**Implementado no repositório:**
- Worker Cloudflare em `backend/chat/src/index.ts`, usando a OpenAI Responses API.
- Prompt de sistema com regras essenciais da metodologia V1.0, limites de evidência e estado OBSERVAR.
- Segredo `OPENAI_API_KEY` mantido como variável secreta do Worker; nenhuma chave foi inserida no código.
- CORS restrito à origem configurada, validação de mensagens, limites de tamanho/histórico, respostas sem cache e `store:false`.
- Rate limit Cloudflare configurado para 10 solicitações por minuto por identificador de cliente/IP; é aproximado e pode ser compartilhado por usuários na mesma rede.
- Configuração Wrangler, instruções de implantação e workflow CI para validar o bundle.
- Aba Conversação do dashboard atualizada para enviar histórico ao endpoint configurável e renderizar respostas reais quando o backend estiver disponível.

**Ainda não implantado / não testado ponta a ponta:**
- Worker não publicado em uma conta Cloudflare.
- Não há `OPENAI_API_KEY` configurada no ambiente de produção.
- URL do Worker ainda não existe; por isso `window.TNL_CHAT_API_URL` permanece vazio e a interface informa que o backend aguarda configuração.
- A integração não foi testada com uma resposta real da OpenAI.
- CORS não é autenticação. Rate limiting é uma proteção aproximada, não autenticação forte; antes de disponibilizar publicamente, adicionar autenticação adequada, limites de gasto/uso e monitoramento.
- O modelo está configurado por variável `OPENAI_MODEL` (padrão inicial `gpt-6.3-astra`); deve ser confirmado como habilitado na organização API antes do deploy.

**Arquivos principais:** `backend/chat/src/index.ts`, `backend/chat/wrangler.toml`, `backend/chat/package.json`, `backend/chat/README.md`, `.github/workflows/chat-backend-check.yml`, `dashboard/index.html` e `dashboard/config.js`.

**Critério de conclusão:** somente marcar como integrado após deploy do Worker, configuração segura dos secrets/vars, URL inserida no frontend, CI aprovado e teste real de conversa de ida e volta. A metodologia e o motor científico permanecem inalterados.

## 5. Conclusão

A interface operacional assistida está implementada no repositório, mas sua publicação web falhou na etapa de configuração do GitHub Pages. A conexão de IA e o backend ainda não existem. A análise ao vivo com liquidação temporal rigorosa permanece bloqueada até a validação do feed. Não declarar a Fase 3 aprovada nem o sistema pronto para trading.
