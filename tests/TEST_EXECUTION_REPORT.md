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
