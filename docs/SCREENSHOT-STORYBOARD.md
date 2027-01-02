# dsh-payroll-audit Screenshot Storyboard

- **Target surface**: DeepSeek Harness Web UI (`1440x900`, light theme, sanitized synthetic data from `samples/quickstart/input/payroll-2026-07.csv`).
- **Existing assets**:
  - `docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png` — real tool result card in DSH Web UI.
  - `docs/assets/quickstart.png` — quickstart terminal output preview.
  - `docs/assets/dsh-payroll-audit-flow-v5-light.svg` — Beijing/Shanghai rule-pack and AST workflow diagram.
  - `docs/social-preview.png` — repository social preview card.

## Shot List

1. **Shot 1 — Four-State Verdict Overview**: Run the quickstart prompt on `samples/quickstart/input/payroll-2026-07.csv`, capturing the `payroll_audit` card with `fail` / `review` / `pass_with_gaps` / `pass` row counts.
2. **Shot 2 — Unchecked Items & Parameter Gaps**: Highlight the upfront disclosure of `disabled_rules` and pending/out-of-window parameters (`unchecked != compliant`).
3. **Shot 3 — Row Findings & Citations**: Show line-level monetary impact amounts and statutory `cite` references verified offline with zero network calls.
