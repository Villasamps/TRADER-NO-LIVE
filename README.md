# TRADER NO LIVE

Laboratório experimental de estudos e pesquisas sobre futebol e mercados ao vivo.

> **Status:** experimental. Este repositório não representa um sistema pronto para apostas automáticas. Não há integração validada com provedores reais de dados ao vivo, eventos timestamped ou odds in-play executáveis.

## Regras metodológicas congeladas — V1.0

- **Favorito de mercado:** equipe com a menor odd pré-jogo no mercado 1X2, comparando mandante e visitante. O empate não define o favorito entre equipes.
- **Tabela:** indicador independente. Divergências entre a classificação/tabela e o favorito de mercado são registradas separadamente, sem forçar concordância.
- **Estados do favorito:** analisar separadamente quando estiver vencendo, empatando ou perdendo.
- **Marcos de observação:** 30 minutos e 78 minutos.
- **Controle temporal:** eventos anteriores ao marco são contexto; não podem ser contabilizados como eventos ocorridos depois dele.
- **Desfechos:** A (2 ou mais escanteios), B (1 ou mais gol) e C (A e B na mesma janela) são avaliados separadamente. C deve ser estimado diretamente.
- **Pressão ofensiva** não equivale automaticamente à capacidade de produzir escanteios ou gols.

## Escopo do motor inicial

O motor determinístico inicial recebe snapshots estruturados e produz uma orientação de observação. A saída operacional é **OBSERVAR**; não libera entradas automaticamente.

## Limitações conhecidas

- Ainda não existe integração validada com provedores reais de dados ao vivo.
- Faltam eventos individuais de escanteios e gols com timestamp confiável para demonstrar ocorrências após os marcos.
- Faltam cotações in-play com timestamp, histórico de preço, spread, suspensões e evidência de execução.
- Totais agregados do segundo tempo não substituem eventos individuais após 78 minutos.
- Odds pré-jogo ainda não têm correspondência exata suficiente com toda a amostra analítica.
- Frequência de eventos não demonstra, por si só, expectativa matemática positiva ou rentabilidade.

## Estrutura prevista do laboratório

Consulte [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) para distinguir o material fundador do acervo científico/metodológico posterior e acompanhar as pendências de implantação.

## Próximas etapas técnicas

1. Importar o pacote fundador V1.0 original, preservando os caminhos e arquivos originais.
2. Executar e registrar os testes unitários do código recebido.
3. Formalizar contratos de dados para odds pré-jogo, snapshots e eventos ao vivo timestamped.
4. Integrar provedores reais e auditar cobertura, latência, sincronização e qualidade.
5. Validar A, B e C separadamente, com divisão temporal treino/teste, calibração e custos de execução.
6. Realizar paper trading antes de qualquer consideração de operação real.

## Segurança e uso

Ferramenta experimental, sem garantia de lucro. Não utilizar isoladamente para apostar dinheiro real. Nenhuma credencial, token ou segredo deve ser versionado neste repositório.


## Estado real da implantação no GitHub

**Auditoria de 20/12/2026:** três commits iniciais foram confirmados, e a árvore remota foi verificada. O relatório está em [tests/TEST_EXECUTION_REPORT.md](tests/TEST_EXECUTION_REPORT.md).

- Documentação inicial e política de dados publicadas.
- Pacote fundador ZIP localizado no Library, mas sua extração foi bloqueada pela indisponibilidade de acesso aos bytes nesta sessão.
- Código-fonte e testes originais ainda não foram importados.
- **Nenhum teste unitário foi executado nesta implantação.** O resumo histórico menciona cinco testes aprovados, mas esse resultado não foi reproduzido aqui.
- Integração com dados live timestamped e odds in-play ainda não existe/foi validada.

Para concluir a importação, anexar diretamente à conversa o arquivo original `TRADER_NO_LIVE_RELEASE_V1.0.zip` ou disponibilizar os arquivos extraídos. Não substituir arquivos existentes sem comparação.
