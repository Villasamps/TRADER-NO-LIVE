# Dados do TRADER NO LIVE

Diretórios reservados:

- `raw/`: arquivos originais de provedores/fontes, imutáveis e com manifesto de proveniência.
- `staging/`: dados normalizados em etapa de conferência; nunca substituir silenciosamente o bruto.

## Regras

- Preservar arquivos de origem e registrar fonte, data de obtenção, versão, cobertura e hash SHA-256.
- Eventos de jogo devem carregar timestamp, minuto/segundo, período, equipe, tipo e identificador de origem.
- Odds devem carregar timestamp de captura, mercado, seleção, preço, lado (back/lay quando aplicável), fonte, estado de suspensão e metadados de liquidez.
- Não misturar estatísticas agregadas do segundo tempo com eventos individuais pós-78'.
- Não versionar credenciais, tokens nem dados pessoais.
- Dados reais só devem ser adicionados quando a origem e a licença permitirem.
