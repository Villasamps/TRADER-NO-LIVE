# Módulo Operacional — TRADER NO LIVE

**Versão:** interface inicial 0.1  
**Estado:** protótipo de navegação publicado; backend operacional pendente.  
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
- Apresenta explicitamente que a conversa ainda não está conectada a um backend.

## O que ainda não faz

- Não consulta partidas nem odds em tempo real.
- Não lê automaticamente os artefatos ou resultados dos workflows.
- Não envia mensagens a um modelo de IA.
- Não executa análises, previsões, apostas ou ordens.
- Não substitui o motor científico nem altera seus parâmetros.

## Arquitetura prevista para a próxima etapa

1. **Frontend:** manter a interface web responsiva em `dashboard/index.html`.
2. **API backend:** criar serviço Python com autenticação e endpoints controlados para status, partidas, eventos, análises e histórico.
3. **Dados:** integrar o adaptador de provedor existente e o ledger append-only; preservar proveniência e timestamps originais.
4. **Chat:** conectar um serviço de IA com contexto documental aprovado, ferramentas limitadas e registro auditável. O chat não poderá inventar dados ausentes.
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
