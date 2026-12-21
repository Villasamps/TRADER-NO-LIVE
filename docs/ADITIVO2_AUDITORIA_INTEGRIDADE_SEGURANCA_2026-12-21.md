# Aditivo 2 — auditoria de integridade temporal, coleta e segurança

**Data:** 21/12/2026  
**Branch:** `main`  
**Escopo:** avaliação temporal, ledger, classificação de período, paginação live e superfície pública do Worker.  
**Preservação:** motor fundador e metodologia científica V1.0 não foram modificados.

## 1. Erros encontrados e corrigidos

### 1.1 Eventos sem ID estável eram tratados como duplicados

A avaliação temporal deduplicava pela chave `(provider, provider_event_id)`. Quando o ID estava ausente, vários eventos do mesmo provedor compartilhavam a chave `(provider, None)`; apenas o primeiro poderia ser contado. Isso podia reduzir artificialmente corners/gols.

**Correção:** eventos sem provedor ou ID estável agora são excluídos individualmente com `missing_or_invalid_event_identity`. O ledger também recusa registrar revisões sem identidade estável. Não se inventa ID para um feed que não fornece identidade confiável.

### 1.2 Ledger JSONL escrevia separador incorreto

A primeira implementação da validação de identidade escreveu os caracteres literais `\\n` em vez de uma quebra de linha real. O CI detectou o erro: `JSONDecodeError: Extra data` ao ler o ledger.

**Correção:** serialização corrigida para uma linha JSON por registro, com quebra de linha real. O teste de retração foi executado novamente e passou.

### 1.3 Paginação live podia terminar incompleta sem aviso

A rotina de partidas live parava no limite de páginas e devolvia os resultados como se fossem completos mesmo com `has_more=true`.

**Correção:** a rotina agora lança `ProviderError` ao atingir o limite ainda com páginas pendentes. Foram adicionados testes para paginação completa e truncamento.

### 1.4 Período do evento era inferido pelo minuto absoluto

O adaptador classificava qualquer minuto acima de 45 como segundo tempo. Isso é incorreto em situações de acréscimos do primeiro tempo (por exemplo, 45+3, quando representado como minuto 48).

**Correção:** o adaptador não presume mais período pelo número do minuto. Usa marcador explícito de período; sem marcador, mantém `period=None`. Foram adicionados testes para impedir a regressão.

## 2. Evidência de CI

A execução intermediária `50913116716` falhou e revelou o defeito de serialização do ledger. O defeito foi corrigido e a execução posterior:

- Run: `50913229424`
- Commit: `cee6668e6c835aa20bad24ad21f80741ea4591a8`
- Workflow: `TRADER NO LIVE — tests`
- Conclusão: **success**
- Motor fundador: **5 testes aprovados**
- Integração raiz: **34 testes aprovados**
- Total: **39 testes aprovados**

A execução também confirmou os testes de identidade ausente, paginação live, período explícito e ledger JSONL.

## 3. Falhas ainda abertas — não aprovar para uso amplo

### P0/P1 — Segurança do backend público

A inspeção de `backend/chat/src/index.ts` encontrou:
- `CHAT_BEARER_TOKEN` é opcional: se não estiver configurado, o endpoint de chat aceita chamadas sem autenticação.
- Os endpoints `/api/identify-list` e `/api/analyze-prints` não verificam bearer token, mesmo quando a variável existe.
- CORS restringe navegadores de outras origens, mas não impede chamadas diretas por scripts ou clientes HTTP.
- O rate limit por IP reduz abuso simples, mas não substitui autenticação e pode ser contornado por múltiplos IPs.
- O painel público não envia bearer token e não tem fluxo de autenticação de operador.

**Decisão necessária antes de uso público/amplo:** escolher e configurar um mecanismo de autenticação real (por exemplo, Cloudflare Access ou token de operador com fluxo de login e secret no Worker). Não inserir token em `dashboard/config.js`, pois seria público. Não habilitar segredo obrigatório sem implantar simultaneamente o fluxo do painel, para não quebrar a interface.

### P1 — Chat persiste conversas no navegador

O painel salva `chatHistory` em `localStorage`. Em aparelho compartilhado, as conversas permanecem acessíveis no mesmo navegador. Deve-se migrar para sessão temporária ou fornecer opção clara de não persistir/limpar dados, além de informar a retenção.

### P1 — Validação de operação do painel

A leitura multimodal depende de inferência do modelo e ainda requer testes com prints reais variados. Teste PNG sintético de transporte não comprova precisão de leitura de partidas reais. Não aprovar extração automática ou monitoramento sem revisão humana.

### P1 — Provedor e temporalidade

- Nenhuma evidência ainda prova timestamps absolutos individuais para corners/gols.
- Sem ID imutável de evento no payload real, revisão/retração não pode ser correlacionada com certeza.
- Não houve amostra real suficiente de sessões live para avaliar latência, cobertura, eventos e paginação em produção.
- O sistema não deve avaliar A/B/C pós-marco usando apenas minuto inteiro.

### P2 — Engenharia e governança

- Acrescentar análise estática, formatação e checagem de tipos ao CI.
- Adicionar testes de contrato para respostas reais anonimizadas do provedor.
- Definir retenção, criptografia e política de acesso aos artefatos JSONL que contêm payload bruto.
- Separar métricas de chamadas, páginas, fixtures únicas e fixtures repetidas; o contador atual de fixtures vistas soma observações por polling, não partidas únicas.
- Confirmar se `status=all` sem janela explícita corresponde ao escopo temporal pretendido pela API; evitar depender de defaults não documentados.
- Fixar versões de Actions e dependências (lockfile) para reprodutibilidade e cadeia de suprimentos.

## 4. Critério de aprovação

| Camada | Estado |
|---|---|
| Motor fundador V1.0 e testes | Aprovado no CI |
| Paginação e integridade básica de eventos | Corrigidas e aprovadas em testes |
| Precisão temporal para 30'/78' | Não aprovado |
| Cobertura real de feed live | Não aprovado |
| Identidade/revisão de eventos do provedor | Parcial; não aprovado para liquidação |
| Segurança do Worker para uso amplo | Não aprovado; autenticação pendente |
| Painel multimodal | Assistido, precisa revisão humana |
| Operação automática/apostas | Bloqueada |

**Conclusão:** correções de engenharia aprovadas pelo CI não significam aprovação científica ou operacional. O sistema permanece em **OBSERVAR**. Nenhuma alteração foi feita aos pesos, limiares, hipóteses ou definições da metodologia V1.0.
