# dsh-payroll-audit Marketplace Overview

Local read-only payroll auditing plugin for DeepSeek Harness. It reads `.xlsx`, `.xlsm`, or `.csv` payroll sheets via `dsh-table-ingest` and validates contribution bases, rates, insurance sets, gross-to-net reconciliation, and cumulative individual income tax withholding against published Beijing (`110000`) and Shanghai (`310000`) parameters, emitting a four-state Markdown report with impact amounts, verifiable statutory citations, and explicit disclosure of unchecked items (`unchecked != compliant`).

## Highlights

- **Four-state row verdicts**: Classifies every row as `fail`, `review`, `pass_with_gaps`, or `pass`; any disabled or skipped rule caps a row at `pass_with_gaps`.
- **Data-driven rule packs & sandboxed AST**: Bundles Beijing (17 rules / 28 derived columns) and Shanghai (7 rules) YAML packs evaluated with a whitelisted arithmetic AST (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) and zero `eval`.
- **Effective windows & parameter gaps**: Parameters resolve within `valid_from` / `valid_to`; missing or `pending` entries resolve to null (never zero), moving dependent rules to `disabled_rules` with unlock conditions.
- **Verifiable citations & read-only offline execution**: Every finding carries monetary impact and a `cite` verified by `check:citations`, with zero file writes, zero network calls, and zero LLM calls.

## Tools

| Tool | Risk Level | Description |
|---|---|---|
| `payroll_audit` | R0 read-only | Audits payroll sheets against city rule/parameter packs and outputs a four-state Markdown report |

## Quick Start

```sh
dsh plugin --profile <name> add dsh-payroll-audit
```

Sample prompt (using `samples/quickstart/input/payroll-2026-07.csv`):

> Audit the bundled 3-row Beijing 2026-07 payroll sample with `dsh-payroll-audit` and list each row's verdict (`fail` / `review` / `pass_with_gaps` / `pass`).

## Security & Scope

- Read-only and fully offline; never modifies source files or caches data. Because report text enters DSH session history, follow your organization's data classification policy before submitting live payroll files.
- Uses a `1.00` CNY tolerance; performs arithmetic and field consistency checks only without generating corrected sheets, filings, or formal compliance rulings.
