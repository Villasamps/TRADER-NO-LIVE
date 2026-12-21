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

Portanto, o endereço público ainda não pode ser declarado ativo. O repositório está privado e a configuração/eligibilidade do GitHub Pages precisa ser verificada pelo proprietário.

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

Se GitHub Pages não estiver disponível para este repositório privado/plano, será necessário escolher uma hospedagem compatível ou alterar a visibilidade do repositório deliberadamente. Não tornar o repositório público sem autorização explícita.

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

## 5. Conclusão

A interface operacional assistida está implementada no repositório, mas sua publicação web falhou na etapa de configuração do GitHub Pages. A conexão de IA e o backend ainda não existem. A análise ao vivo com liquidação temporal rigorosa permanece bloqueada até a validação do feed. Não declarar a Fase 3 aprovada nem o sistema pronto para trading.
