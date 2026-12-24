# dsh-payroll-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Auditoria local somente leitura, sem chamadas de rede nem chamadas de modelo
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **4,926** (2026-10-23 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-23:2026-12-21/dsh-payroll-audit); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

![dsh-payroll-audit tool result card screenshot](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Visão geral

`dsh-payroll-audit` é um plugin local de auditoria de folha de pagamento para DeepSeek Harness. Ele lê planilhas `.xlsx`, `.xlsm` ou `.csv` via `dsh-table-ingest` e valida bases declaradas de contribuição, alíquotas, conjuntos de seguros, conciliação bruto-líquido e retenção acumulada de imposto de renda frente aos parâmetros públicos de Pequim e Xangai, produzindo um relatório em quatro estados com valores de impacto, citações legais e divulgação explícita de itens não verificados (`não verificado ≠ conforme`).

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# ex.: dsh plugin --profile web add dsh-payroll-audit
```

2. Configuração mínima (`cordis.patch.yml`, padrão com regras de Pequim 2026-07):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Verifique com o exemplo incluído de 3 linhas de Pequim 2026-07:

```sh
node samples/quickstart/run.mjs --check
```

Desinstalação: `dsh plugin --profile web remove dsh-payroll-audit`.

## Principais recursos

- **Vereditos por linha em quatro estados**: classifica cada linha como `fail`, `review`, `pass_with_gaps` ou `pass`. Qualquer regra desativada ou ignorada limita a linha a `pass_with_gaps` para que lacunas nunca sejam relatadas como conformes.
- **Pacotes de regras guiados por dados e AST em lista branca**: inclui pacotes de Pequim (`rules/payroll-bj-2026.yaml`, 17 regras / 28 colunas derivadas) e Xangai (`rules/payroll-sh-2026.yaml`, 7 regras) avaliados por um AST aritmético isolado (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) sem `eval`.
- **Janelas de vigência e lacunas de parâmetros**: parâmetros são resolvidos dentro de `valid_from`/`valid_to`; entradas ausentes ou `pending` resolvem para nulo (nunca zero), movendo regras dependentes para `disabled_rules` com condições de desbloqueio.
- **Valores de impacto e citações verificáveis**: cada achado relata o impacto monetário e um `cite` de regra (validado por `check:citations`) referenciando avisos municipais públicos e o Anúncio N.º 61 (2018) da STA.

## Como funciona

![dsh-payroll-audit workflow diagram](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` carrega a folha via `dsh-table-ingest`, calcula colunas derivadas e avalia regras ativas contra o pacote de parâmetros da cidade selecionada, gerando um relatório Markdown com itens não verificados e lacunas antes dos achados por linha.

![dsh-payroll-audit quickstart terminal output](docs/assets/quickstart.png)

## Comandos, ferramentas e interface

Plugin de ferramenta somente Host sem comandos slash, rotas web ou painéis de UI cliente. Registra 1 ferramenta somente leitura:

| Ferramenta | Nível de risco | Descrição |
|---|---|---|
| `payroll_audit` | R0 somente leitura | Audita folhas de pagamento contra pacotes municipais de regras/parâmetros e gera um relatório Markdown em quatro estados |

Consulte [docs/configuration.md](docs/configuration.md) para parâmetros e colunas de entrada.

## Configuração

Configure `timeoutMs` (padrão `120000`), `rulePackFile` (padrão `rules/payroll-bj-2026.yaml`) e `paramsFile` (padrão `rules/params-110000.yaml`) via `cordis.yml` ou `cordis.patch.yml`. Alterne para Xangai usando `rules/payroll-sh-2026.yaml` e `rules/params-310000.yaml`. Veja [docs/configuration.md](docs/configuration.md) para a referência completa.

## Limites de segurança, permissões e limitações conhecidas

- **Somente leitura e offline**: lê apenas a planilha informada; não grava de volta, não mantém cache e não faz chamadas de rede ou de modelo. A saída entra no histórico da sessão DSH — aplique a política de classificação de dados da sua organização antes de enviar folhas reais.
- **Cobertura de cidades e períodos**: inclui parâmetros de Pequim (`110000`) e Xangai (`310000`) vigentes a partir de `2026-07`. Regras sem alíquotas de fonte primária (saúde, maternidade, faixas de acidente de trabalho, salário mínimo: 3 em Pequim, 4 em Xangai) ficam desativadas e listadas explicitamente.
- **Escopo de auditoria**: usa tolerância de `1.00` CNY (`round_half_up_to_fen`); executa apenas checagens aritméticas e de consistência de campos, sem gerar folhas corrigidas, declarações ou pareceres formais de conformidade.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| Dependências de execução | `dsh-table-ingest ^0.2.1` |
| Formatos de entrada | `.xlsx` / `.xlsm` / `.csv` (passe `period` se a planilha omitir a coluna `period`) |

## Extensões e uso avançado

- **Troca de cidade por chamada**: sobrescreva `rulePackFile` e `paramsFile` em chamadas individuais de `payroll_audit` para auditar Xangai ou pacotes municipais personalizados sem alterar os padrões do perfil.
- **Pacotes municipais personalizados**: crie arquivos YAML baseados em `rules/params-110000.yaml` (com `valid_from`/`valid_to`, `next_review_by` e citações) para reutilizar o mesmo motor.

## FAQ

**Parâmetros ausentes são tratados como zero?**  
Não. Entradas marcadas como `pending` ou fora da janela `valid_from`/`valid_to` resolvem para nulo; regras dependentes vão para `disabled_rules` ou `skipped` e limitam a linha a `pass_with_gaps`.

**E se minha planilha não tiver a coluna `period`?**  
Passe `period` (ex.: `2026-07`) explicitamente na chamada; omitir ambos falha rapidamente com uma mensagem clara.

**Qual é o custo de desempenho?**  
Aritmética puramente local sem chamadas de rede ou LLM; planilhas com centenas de linhas terminam bem abaixo do limite padrão de `120000` ms.

## Ecossistema e interoperabilidade

- Baseado em [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) e compatível com [dsh-labor-contract](https://github.com/PerryLink/dsh-labor-contract), [dsh-attendance-check](https://github.com/PerryLink/dsh-attendance-check) e [dsh-finclose-workbench](https://github.com/PerryLink/dsh-finclose-workbench) para fluxos de RH e fechamento mensal.
- Veja [docs/family.md](docs/family.md) para o catálogo completo de 99 plugins PerryLink DSH.

## Desenvolvimento e licença

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` executa `typecheck`, `vitest`, verificação de citações, sincronização de README, verificação autocontida e validação de lockfile. Licenciado sob [Apache License 2.0](LICENSE). Plugin comunitário, sem afiliação oficial com a DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
