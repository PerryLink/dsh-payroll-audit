# dsh-payroll-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Local read-only audit, no network calls, no model calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **4,926** (2026-10-23 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-23:2026-12-21/dsh-payroll-audit); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

![dsh-payroll-audit tool result card screenshot](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Overview

`dsh-payroll-audit` is a local payroll auditing plugin for DeepSeek Harness. It reads `.xlsx`, `.xlsm`, or `.csv` payroll sheets via `dsh-table-ingest` and validates declared contribution bases, rates, insurance sets, gross-to-net reconciliation, and cumulative individual income tax withholding against published Beijing and Shanghai parameters, producing a four-state audit report with impact amounts, statutory citations, and explicit disclosure of unchecked items (`unchecked != compliant`).

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# e.g., dsh plugin --profile web add dsh-payroll-audit
```

### Try this first after install

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(Bundled sample: `samples/quickstart/input/payroll-2026-07.csv`)*


2. Minimal configuration (`cordis.patch.yml`, defaults to Beijing 2026-07 rules):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Verify with the bundled 3-row Beijing 2026-07 sample:

```sh
node samples/quickstart/run.mjs --check
```

Uninstall with `dsh plugin --profile web remove dsh-payroll-audit`.

**First-run chat prompt:** *"Audit the bundled 3-row Beijing 2026-07 payroll sample with `dsh-payroll-audit` and list each row's verdict (`fail` / `review` / `pass_with_gaps` / `pass`)."*

## Core Capabilities

- **Four-State Row Verdicts**: Classifies every row as `fail`, `review`, `pass_with_gaps`, or `pass`. Any disabled or skipped rule caps the row at `pass_with_gaps` so missing data is never reported as compliant.
- **Data-Driven Rule Packs & Whitelisted AST**: Bundles Beijing (`rules/payroll-bj-2026.yaml`, 17 rules / 28 derived columns) and Shanghai (`rules/payroll-sh-2026.yaml`, 7 rules) packs evaluated with a sandboxed arithmetic AST (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) and zero `eval`.
- **Effective Windows & Parameter Gaps**: Parameters resolve within `valid_from`/`valid_to` windows; missing or `pending` entries resolve to null (never zero), moving dependent rules into `disabled_rules` with unlock conditions.
- **Impact Amounts & Verifiable Citations**: Each finding reports monetary impact and a rule `cite` (verified by `check:citations`) referencing published municipal notices and STA Announcement No. 61 (2018).

## How It Works

![dsh-payroll-audit workflow diagram](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` loads the payroll sheet via `dsh-table-ingest`, evaluates derived columns and active rules against the selected city parameter pack, and renders a Markdown report listing unchecked items and parameter gaps ahead of row-level findings.

![dsh-payroll-audit quickstart terminal output](docs/assets/quickstart.png)

## Commands, Tools & UI

This is a host-only tool plugin with no slash commands, web routes, or client UI slots. It registers 1 read-only tool:

| Tool | Risk Level | Description |
|---|---|---|
| `payroll_audit` | R0 read-only | Audits payroll sheets against city rule/parameter packs and outputs a four-state Markdown report |

See [docs/configuration.md](docs/configuration.md) for parameters and input columns.

## Configuration

Configure `timeoutMs` (default `120000`), `rulePackFile` (default `rules/payroll-bj-2026.yaml`), and `paramsFile` (default `rules/params-110000.yaml`) via `cordis.yml` or `cordis.patch.yml`. Switch to Shanghai using `rules/payroll-sh-2026.yaml` and `rules/params-310000.yaml`. See [docs/configuration.md](docs/configuration.md) for the complete reference.

## Security Boundaries, Permissions & Known Limitations

- **Read-Only & Offline**: Only reads the specified spreadsheet; writes nothing back, keeps no cache, and makes zero network or model calls. Tool output enters the DSH session history—apply your organization's data classification policy before submitting live payroll files.
- **City & Period Coverage**: Ships Beijing (`110000`) and Shanghai (`310000`) parameters effective from `2026-07`. Rules lacking primary-source rates (medical, maternity, industry injury tiers, minimum wage: 3 in Beijing, 4 in Shanghai) are disabled and listed explicitly.
- **Audit Scope**: Uses a `1.00` CNY tolerance (`round_half_up_to_fen`); performs arithmetic and field consistency checks only, without generating corrected payroll sheets, filings, or formal compliance rulings.

## Compatibility

| Dimension | Requirement |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Runtime Dependencies | `dsh-table-ingest ^0.2.1` |
| Input Formats | `.xlsx` / `.xlsm` / `.csv` (pass `period` if the sheet omits a `period` column) |

## Extensions & Advanced Usage

- **Per-Call City Switching**: Override `rulePackFile` and `paramsFile` on individual `payroll_audit` calls to audit Shanghai or custom municipal packs without changing profile defaults.
- **Custom Municipal Parameter Packs**: Author new YAML parameter files modeled after `rules/params-110000.yaml` (with `valid_from`/`valid_to`, `next_review_by`, and citations) to reuse the same engine.

## FAQ

**Are missing parameters treated as zero?**  
No. Entries marked `pending` or outside their `valid_from`/`valid_to` window resolve to null; dependent rules move to `disabled_rules` or `skipped` and cap the row at `pass_with_gaps`.

**What if my spreadsheet has no `period` column?**  
Pass `period` (e.g., `2026-07`) explicitly in the tool call; omitting both fails fast with a clear error.

**What is the runtime overhead?**  
Pure local arithmetic with zero network or LLM calls; sheets with hundreds of rows finish well within the default `120000` ms timeout.

## Ecosystem & Interoperability

- Builds on [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) and pairs with [dsh-labor-contract](https://github.com/PerryLink/dsh-labor-contract), [dsh-attendance-check](https://github.com/PerryLink/dsh-attendance-check), and [dsh-finclose-workbench](https://github.com/PerryLink/dsh-finclose-workbench) for HR and monthly close workflows.
- See [docs/family.md](docs/family.md) for the full 99-plugin PerryLink DSH catalog.

## Development & License

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` runs `typecheck`, `vitest`, citation checks, README sync checks, self-contained verification, and lockfile checks. Licensed under [Apache License 2.0](LICENSE). Community plugin, not affiliated with DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
