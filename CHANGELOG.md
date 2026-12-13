# Changelog

## [Unreleased]

## [0.1.11] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.1.10] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.1.9] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.1.8] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.1.7] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.1.6] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.1.5] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## 0.1.1

- Require `dsh-table-ingest` `^0.2.1`, which adds the ZIP entry-count, per-entry and cumulative output budgets requested in the dshopen review. No rule or report change.

## 0.1.0

First release, covering Beijing and Shanghai from 2026-07.

- Rule packs are data: derived columns are restricted arithmetic expressions
  (whitelisted parser, no `eval`), rules are conditions over those columns.
- Parameters are addressed by dotted key and read from the official parameter
  document, with provenance (document, URL, evidence level, retrieval date)
  carried into every citation.
- **A missing parameter resolves to nothing, not zero.** The affected rules are
  declared in `disabled_rules`, never run, and are listed in the report under
  "未核验项", so "no finding" cannot be read as "compliant".
- **Four-state verdict** (`pass` / `pass_with_gaps` / `review` / `fail`): a row
  with unchecked rules is never reported as passing.
- Impact is computed per finding, e.g. a base below the floor reports the
  contribution shortfall rather than just "base too low".
- Two packs ship: Beijing 2026 (17 rules, 28 derived columns) and Shanghai 2026.
  Shanghai's housing fund is 5%–7%, not the national 5%–12%, which is why rates
  come from the parameter file.
- The YAML reader now accepts a flow mapping as a sequence item (`- {a: b}`).
  Before this, every rule condition was read as a string and the engine rejected
  the pack — which is the correct failure, but the reader was wrong.
- 25 tests over the shipped packs, the parameter documents, the expression
  language and the four-state verdict.
