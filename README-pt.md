# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Auditoria local somente leitura, sem rede, sem chamadas a modelos

![Captura do cartão de resultado do dsh-payroll-audit](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Visão geral

`dsh-payroll-audit` é um plugin local de auditoria de folha de pagamento para DeepSeek Harness. Lê planilhas `.xlsx`, `.xlsm` ou `.csv` via `dsh-table-ingest` e valida bases de contribuição, alíquotas, conjuntos de seguro, conciliação bruto-líquido e retenção acumulada de imposto de renda contra parâmetros publicados de Pequim e Xangai, emitindo um relatório de quatro estados com valores de impacto, citações legais e divulgação explícita de itens não verificados (`não verificado != conforme`).

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# ex.: dsh plugin --profile web add dsh-payroll-audit
```

### Experimente primeiro após instalar

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(Amostra incluída: `samples/quickstart/input/payroll-2026-07.csv`)*

2. Configuração mínima (`cordis.patch.yml`, padrão com regras de Pequim 2026-07):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Verifique com a amostra de 3 linhas de Pequim 2026-07:

```sh
node samples/quickstart/run.mjs --check
```

Desinstale com `dsh plugin --profile web remove dsh-payroll-audit`.

## Recursos principais

- **Vereditos de linha em quatro estados**: Classifica cada linha como `fail`, `review`, `pass_with_gaps` ou `pass`. Qualquer regra desabilitada ou ignorada limita a linha a `pass_with_gaps` para que dados ausentes nunca pareçam conformes.
- **Pacotes de regras e AST em lista branca**: Traz pacotes de Pequim (`rules/payroll-bj-2026.yaml`, 17 regras / 28 colunas derivadas) e Xangai (`rules/payroll-sh-2026.yaml`, 7 regras) avaliados por um AST aritmético isolado (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) sem `eval`.
- **Janelas de vigência e lacunas de parâmetros**: Parâmetros são resolvidos dentro de `valid_from`/`valid_to`; entradas ausentes ou `pending` viram null (nunca zero), movendo regras dependentes para `disabled_rules` com condições de desbloqueio.
- **Valores de impacto e citações verificáveis**: Cada achado informa o impacto financeiro e uma `cite` verificada por `check:citations` referenciando avisos municipais e o Anúncio STA n.º 61 (2018).

## Como funciona

![Diagrama de fluxo do dsh-payroll-audit](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` carrega a folha via `dsh-table-ingest`, avalia colunas derivadas e regras ativas contra o pacote da cidade escolhida e renderiza um relatório Markdown listando itens não verificados e lacunas antes dos achados por linha.

![Saída de terminal quickstart do dsh-payroll-audit](docs/assets/quickstart.png)

## Comandos, ferramentas e UI

Plugin de ferramenta somente no host sem comandos slash, rotas web ou painéis UI. Registra 1 ferramenta somente leitura:

| Ferramenta | Nível de risco | Descrição |
|---|---|---|
| `payroll_audit` | R0 somente leitura | Audita folhas de pagamento contra pacotes municipais de regras/parâmetros e gera relatório Markdown de quatro estados |

Veja [docs/configuration.md](docs/configuration.md) para parâmetros e colunas de entrada.

## Configuração

Configure `timeoutMs` (padrão `120000`), `rulePackFile` (padrão `rules/payroll-bj-2026.yaml`) e `paramsFile` (padrão `rules/params-110000.yaml`) em `cordis.yml` ou `cordis.patch.yml`. Para Xangai, use `rules/payroll-sh-2026.yaml` e `rules/params-310000.yaml`. Consulte [docs/configuration.md](docs/configuration.md) para referência completa.

## Limites de segurança, permissões e limitações conhecidas

- **Somente leitura e offline**: Apenas lê a planilha indicada; não escreve nada, não mantém cache e não faz chamadas de rede ou modelos. Como a saída entra no histórico da sessão DSH, aplique a política de classificação de dados da organização antes de enviar folhas reais.
- **Cobertura de cidades e períodos**: Inclui parâmetros de Pequim (`110000`) e Xangai (`310000`) vigentes a partir de `2026-07`. Regras sem alíquotas de fonte primária (3 em Pequim, 4 em Xangai) ficam desabilitadas e listadas explicitamente.
- **Escopo de auditoria**: Tolerância de `1.00` CNY (`round_half_up_to_fen`); realiza apenas verificações aritméticas e de consistência sem gerar folhas corrigidas, declarações ou pareceres formais.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Dependências de execução | `dsh-table-ingest ^0.2.1` |
| Formatos de entrada | `.xlsx` / `.xlsm` / `.csv` (informe `period` se a planilha não tiver coluna `period`) |

## Extensões e uso avançado

- **Troca de cidade por chamada**: Substitua `rulePackFile` e `paramsFile` em chamadas individuais ao `payroll_audit` para auditar Xangai ou pacotes municipais personalizados sem alterar o perfil.
- **Pacotes municipais personalizados**: Crie novos YAMLs de parâmetros seguindo `rules/params-110000.yaml` (com `valid_from`/`valid_to`, `next_review_by` e citações) para reutilizar o mesmo motor.

## FAQ

**Parâmetros ausentes são tratados como zero?**  
Não. Entradas marcadas como `pending` ou fora de `valid_from`/`valid_to` viram null; regras dependentes vão para `disabled_rules` ou `skipped` e limitam a linha a `pass_with_gaps`.

**E se minha planilha não tiver coluna `period`?**  
Passe `period` (ex.: `2026-07`) explicitamente na chamada; omitir ambos falha imediatamente com erro claro.

**Qual é o custo de execução?**  
Aritmética puramente local sem rede ou LLM; planilhas com centenas de linhas terminam muito abaixo do limite padrão de `120000` ms.

## Ecossistema e interoperabilidade

- Baseia-se em `dsh-table-ingest` e combina com `dsh-labor-contract`, `dsh-attendance-check` e `dsh-finclose-workbench` em fluxos de RH e fechamento mensal.
- Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` executa `typecheck`, `vitest`, verificação de citações, sincronização de README, verificação autocontida e lockfile. Licenciado sob [Apache License 2.0](LICENSE); plugin comunitário não afiliado à DeepSeek.
