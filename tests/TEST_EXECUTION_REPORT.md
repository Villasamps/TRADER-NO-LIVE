# Relatório de importação e testes — TRADER NO LIVE v1.0

**Data:** 2026-12-20 | **Branch:** `main` | **Repositório:** privado

## Inventário do ZIP
- ZIP: 60.716 bytes; 20 arquivos físicos; 72.770 bytes descompactados.
- 18 arquivos de projeto (fontes, testes, configuração, modelos e relatórios).
- 2 arquivos `__pycache__` (artefatos temporários) excluídos do Git.
- Estrutura de destino: `release/TRADER_NO_LIVE_RELEASE_V1.0/`.
- Importados e verificados no GitHub: **16 de 18 arquivos de projeto**.
- Pendentes de importação binária: `reports/TRADER_NO_LIVE_Documento_Consolidacao_V1.0.docx` e `reports/TRADER_NO_LIVE_Resumo_Executivo_V1.0.pdf`. O conteúdo binário desses dois arquivos não foi publicado nesta etapa; os demais caminhos, incluindo `docs/ESTADO_DOS_DADOS.md`, estão no repositório.
- Os arquivos de raiz que já existiam foram preservados, sem sobrescrita.

## Testes automatizados
Comando executado dentro da raiz do pacote:
```bash
python -m unittest discover -s tests -v
```
**PASSOU: 5 testes, 0 falhas, exit code 0.**
- `test_favorite_from_odds` — PASSOU
- `test_favorite_losing` — PASSOU
- `test_market_table_divergence` — PASSOU
- `test_missing_odds` — PASSOU
- `test_no_auto_entry` — PASSOU

O `requirements.txt` informa que o motor usa somente a biblioteca padrão do Python.

## GitHub Actions
Workflow adicionado em `.github/workflows/tests.yml`, na raiz do repositório, para executar os testes no diretório `release/TRADER_NO_LIVE_RELEASE_V1.0` em push e pull request. O workflow foi publicado; ainda não há execução hospedada registrada na consulta feita após o commit.

## Limites
Os testes unitários não validam integração com provedores externos, eventos live timestamped, odds in-play executáveis, paper trading prolongado ou rentabilidade. Nenhuma aposta automática foi habilitada.


## Aditivo — CI consolidado da raiz e da Fase 3 (2026-12-21)

Este documento mantém o registro histórico da importação. Seu texto inicial descreve a etapa de 20/12/2026 e não deve ser interpretado como estado atual.

- Workflow raiz atual: .github/workflows/tests.yml.
- Suíte do pacote fundador: 5 testes em release/TRADER_NO_LIVE_RELEASE_V1.0/tests.
- Suíte de integração na raiz: 15 testes distribuídos em test_provider_adapter.py, test_event_integrity.py e test_live_observer.py.
- Execução hospedada confirmada: GitHub Actions run 50715216205, commit b7cd0bf929666b7adc2ed9f06b43374b79b38708, conclusão success; etapas de testes do motor V1.0 e integração da raiz concluídas com sucesso.
- Execuções posteriores em commits de documentação/README também são consultadas no relatório final da auditoria. Não atribuir resultado a um commit posterior sem consultar sua execução correspondente.

Os testes do observador usam fixtures sintéticas para verificar deduplicação heurística, revisão de payload, desaparecimento sem falsa retração e ausência de timestamp inventado. Não constituem evidência de comportamento real do provedor.

A primeira sessão real da Fase 3 está registrada como Actions run 50715216228. Na data desta atualização, ainda estava in_progress; nenhum resultado esportivo ou artefato final foi declarado.
