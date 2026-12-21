# Aditivo — auditoria estrutural e correções

**Data:** 21/12/2026  
**Branch:** `main`  
**Escopo:** revisão adicional do adaptador de fixtures e regressão de testes.  
**Regra de preservação:** pacote fundador e metodologia científica V1.0 não foram alterados.

## Achado corrigido — paginação silenciosa da janela de fixtures

A rotina `list_window_fixtures()` consultava apenas uma página, embora o endpoint exponha paginação. Isso podia produzir uma amostra incompleta sem sinalizar a limitação ao chamador.

### Correção publicada
- Implementada paginação explícita por `page`, com limite configurável.
- Mantido o limite máximo de 50 registros por página quando `events,stats` são incluídos.
- Deduplicação de fixtures pelo ID do provedor.
- Validação de `per_page`, `max_pages` e intervalo temporal.
- Se a API indicar que ainda existem páginas após o limite configurado, a rotina agora lança `ProviderError` e não devolve uma lista parcial como se fosse completa.

## Testes de regressão adicionados

Foram adicionados três testes:
1. Percorrer páginas e deduplicar IDs repetidos.
2. Recusar truncamento quando `has_more=true` no limite de páginas.
3. Validar limites de paginação e intervalo temporal.

## Evidência de CI

- Commit da correção do adaptador: `ca82e117dc5ad25e81c7f189bd2f089df07f4bca`.
- Commit dos testes: `f6cff64f6810f7783ea133d54fa8f57f3acc8d2f`.
- GitHub Actions run: `50906855568`.
- Workflow: `TRADER NO LIVE — tests`.
- Resultado: **success**.
- Suíte do motor fundador: **5 testes aprovados**.
- Suíte de integração raiz: **26 testes aprovados**.
- Total observado nesta execução: **31 testes aprovados**, sem falhas.

## Pendências estruturais que permanecem

| Área | Estado | Consequência |
|---|---|---|
| Eventos do provedor | Minuto inteiro; sem timestamp UTC individual comprovado | Não liquidar resultados pós-30'/78' com esses eventos |
| Identidade de evento sem ID do provedor | Hash do payload é identidade heurística | Correções de payload sem ID estável não podem ser ligadas com certeza ao mesmo evento |
| Cobertura live | Sessões anteriores sem partidas live observadas | Feed ainda não validado em operação real |
| Autenticação do painel/backend | CORS e rate limit não equivalem a autenticação do operador | Não liberar uso público amplo ou ações sensíveis |
| Persistência operacional | Painel não consome artefatos nem persiste lista/monitoramento | Ainda não existe ciclo operacional completo no painel |
| CI de qualidade | Testes unitários existem; faltam verificações automáticas adicionais de estilo, tipos e cobertura | Qualidade está parcialmente automatizada |

## Decisão operacional

A correção de paginação melhora a integridade da coleta, mas não transforma a fonte em feed temporalmente validado. O sistema continua em **OBSERVAR**. Não habilitar apostas, sinais automáticos ou reconstrução de eventos pós-marco sem timestamps individuais confiáveis.

Nenhuma regra, limiar, peso ou definição científica da V1.0 foi modificada.
