# Módulo Operacional — TRADER NO LIVE

**Versão:** interface inicial 0.1  
**Estado:** painel publicado; backend Cloudflare Workers AI implantado; chat validado em produção; leitura multimodal em validação automatizada e funcional.  
**Metodologia:** V1.0 preservada e congelada. Estado de operação: OBSERVAR.

## Objetivo

Disponibilizar uma central de acesso ao laboratório com:
- Painel de estado operacional e limitações conhecidas.
- Comandos de acesso às rotinas de observação, smoke test, testes, documentação, dados e auditoria.
- Aba de conversação no formato chat, preparada para futura integração.
- Área de rotinas e histórico com links para GitHub Actions.

## O que esta versão realmente faz

- Exibe informações estáticas verificadas no README do repositório.
- Abre as páginas existentes de workflows e documentação.
- Permite navegar entre Painel, Conversação e Rotinas.
- Conversação conectada ao Cloudflare Worker usando Cloudflare Workers AI.
- Leitura direta de prints de partidas via `/api/analyze-prints`.
- Leitura direta de prints de listas via `/api/identify-list`, com confirmação humana ainda pendente.

## O que ainda não faz

- Não consulta partidas nem odds em tempo real.
- Não lê automaticamente os artefatos ou resultados dos workflows.
- Não confirma automaticamente partidas extraídas nem inicia monitoramento a partir da lista.
- Não possui autenticação robusta do operador; CORS e rate limit não substituem autenticação.
- Não executa análises, previsões, apostas ou ordens.
- Não substitui o motor científico nem altera seus parâmetros.

## Arquitetura prevista para a próxima etapa

1. **Frontend:** manter a interface web responsiva em `dashboard/index.html`.
2. **API backend:** Worker Cloudflare publicado com Workers AI para chat e leitura de imagens; ampliar endpoints controlados para status, partidas, eventos, análises e histórico.
3. **Dados:** integrar o adaptador de provedor existente e o ledger append-only; preservar proveniência e timestamps originais.
4. **Chat:** Cloudflare Workers AI conectado no Worker. Próxima evolução: contexto documental aprovado, ferramentas limitadas e registro auditável. O chat não poderá inventar dados ausentes.
5. **Persistência:** armazenar conversas, consultas e relatórios com separação entre dados observados, inferências e resultados calculados.
6. **Segurança:** credenciais apenas em secrets/variáveis de ambiente no servidor; nunca no JavaScript do navegador.
7. **Publicação:** hospedar frontend e backend em ambiente compatível com autenticação e variáveis seguras. GitHub Pages, isoladamente, não fornece backend nem protege chaves de API.

## Comandos que deverão ser conectados

- Atualizar status do provedor.
- Consultar partidas disponíveis.
- Iniciar/parar observação autorizada.
- Consultar eventos e integridade temporal.
- Executar análise retrospectiva.
- Gerar relatório.
- Auditar previsão versus resultado.
- Conversar com o assistente sobre dados e documentos do projeto.

Cada comando deverá informar se foi executado, qual fonte utilizou, quando foi consultada e se os dados são completos. Até validação temporal adequada, o resultado operacional continua OBSERVAR.

## Critérios de aceite

- Nenhuma alteração à metodologia V1.0.
- Nenhuma aposta ou ordem automática.
- Nenhum dado sintético apresentado como dado real.
- O painel distingue conectividade, cobertura, qualidade temporal e disponibilidade.
- O chat identifica lacunas e cita a origem das informações.
- Testes automatizados para endpoints, permissões, integridade dos eventos e auditoria.


## Atualização técnica — 2026-12-21

- Provedor de IA atual: Cloudflare Workers AI, modelo `@cf/google/gemma-4-26b-a4b-it`; não há chamada direta à Gemini API.
- Chat em produção validado por smoke test HTTP 200 com resposta não vazia.
- Endpoints `/api/identify-list` e `/api/analyze-prints` aceitam multipart com até 8 imagens; saídas exigem revisão humana.
- O workflow de deploy inclui teste multimodal com PNG sintético para comprovar o transporte de imagem até o modelo. Esse teste técnico não comprova precisão de OCR em prints reais.
- O painel foi alinhado aos endpoints atuais e não deve exibir instruções de configuração Gemini/OpenAI.
- Ainda não há confirmação humana persistida de partidas, monitoramento iniciado a partir da lista, alertas Telegram ou histórico operacional persistente.
- O endpoint legado `/api/match-prints` e a integração Cloudinary não fazem parte do fluxo atual de leitura direta e não bloqueiam o deploy.
