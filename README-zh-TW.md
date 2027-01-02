# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 僅本地唯讀核對、零網路請求、零模型呼叫

![dsh-payroll-audit 工具結果卡片截圖](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## 簡介

`dsh-payroll-audit` 是面向 DeepSeek Harness 的本地算薪核對外掛。它透過 `dsh-table-ingest` 讀取 `.xlsx`、`.xlsm` 或 `.csv` 薪資表，依據已公開的北京/上海社保、公積金與個稅參數逐列核對繳費基數上下限、費率、險種、應發實發勾稽與累計預扣個稅，輸出附帶 `reason_code`、影響金額與條款引文的四態核驗報告，並將未取得參數的規則明確列為未核驗項（`未核驗 ≠ 合規`）。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# 例如：dsh plugin --profile web add dsh-payroll-audit
```

### 裝完後第一句試試

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(隨包樣例：`samples/quickstart/input/payroll-2026-07.csv`)*

2. 最小配置（`cordis.patch.yml`，預設使用北京 2026-07 規則包）：

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. 執行隨包 3 列北京 2026-07 樣例驗證：

```sh
node samples/quickstart/run.mjs --check
```

解除安裝：`dsh plugin --profile web remove dsh-payroll-audit`。

## 核心能力

- **逐列四態判定階梯**：區分 `fail`、`review`、`pass_with_gaps` 與 `pass`。凡有停用或略過規則，該列最高判定為 `pass_with_gaps`，絕不將未查驗呈現為合規。
- **資料驅動規則包與白名單 AST**：內建北京（`rules/payroll-bj-2026.yaml`，17 條規則、28 個派生欄）與上海（`rules/payroll-sh-2026.yaml`，7 條規則）規則包；採用無 `eval` 的白名單算術求值（`round`、`min`、`max`、`nz`、`sum`、`abs`、`bracket_rate`）。
- **生效視窗與參數缺口透明化**：參數依 `valid_from` / `valid_to` 視窗解析，缺漏或 `pending` 值解析為空而非 0，相依規則自動轉入 `disabled_rules` 並附解封條件。
- **影響金額與可核引文**：每條命中差異皆附帶影響金額與 `cite` 條款引文（受 `check:citations` 驗證），對照市政公告與國稅總局 2018 年第 61 號公告。

## 工作原理

![dsh-payroll-audit 核對流程圖](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` 經 `dsh-table-ingest` 載入薪資表並套用指定城市規則與參數檔，於白名單 AST 引擎計算派生欄後逐列評估規則，依「未核驗項 → 參數缺口 → 差異明細」輸出 Markdown 報告。

![dsh-payroll-audit quickstart 終端輸出](docs/assets/quickstart.png)

## 命令、工具與介面

本外掛為純 Host 工具外掛，不註冊斜線命令、Web 路由或用戶端 UI 面板，僅註冊 1 個唯讀工具：

| 工具 | 風險等級 | 說明 |
|---|---|---|
| `payroll_audit` | R0 唯讀 | 依城市規則包與官方參數檔逐列核對薪資表並輸出四態 Markdown 報告 |

完整參數與輸入欄位清單見 [docs/configuration.md](docs/configuration.md)。

## 配置

透過 `cordis.yml` 或 `cordis.patch.yml` 配置 `timeoutMs`（預設 `120000`）、`rulePackFile`（預設 `rules/payroll-bj-2026.yaml`）與 `paramsFile`（預設 `rules/params-110000.yaml`）；切換上海請指向 `rules/payroll-sh-2026.yaml` 與 `rules/params-310000.yaml`。詳見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **唯讀與零外聯**：僅讀取指定試算表，不寫回原件、不留快取、不聯網、不呼叫模型；報告文字會進入 DSH 會話紀錄，提交真實薪資表前請依組織資料分級規範評估。
- **城市與期間範圍**：內建北京（`110000`）與上海（`310000`）自 `2026-07` 起參數；缺乏一手費率的規則（北京 3 條、上海 4 條）預設停用並明確揭露。
- **核對範圍**：金額容差 `1.00` 元（四捨五入至分）；僅執行算術與欄位一致性核對，不產出更正薪資表、申報檔或正式合規意見。

## 相容性

| 維度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 執行期相依套件 | `dsh-table-ingest ^0.2.1` |
| 輸入格式 | `.xlsx` / `.xlsm` / `.csv`（無 `period` 欄時須顯式傳入 `period`） |

## 擴充與進階

- **單次呼叫切換城市**：無須更動 profile，呼叫 `payroll_audit` 時覆寫 `rulePackFile` 與 `paramsFile` 即可核對上海或自訂城市規則包。
- **自訂城市參數包**：參照 `rules/params-110000.yaml`（含 `valid_from` / `valid_to`、`next_review_by` 與條款引文）撰寫新城市參數檔即可複用引擎。

## FAQ

**缺漏參數會被當成 0 計算嗎？**  
不會。標記為 `pending` 或超出 `valid_from`/`valid_to` 視窗的項目一律解析為空，相依規則轉入 `disabled_rules` 或 `skipped`，且該列最高判定為 `pass_with_gaps`。

**薪資表沒有 `period` 欄位怎麼辦？**  
於工具呼叫時顯式傳入 `period`（如 `2026-07`）；若兩者皆缺，工具會立即回報錯誤提示補齊。

**執行效能開銷如何？**  
純本地白名單算術求值，無網路或 LLM 呼叫；數百列薪資表遠低於預設 `120000` 毫秒逾時上限。

## 生態與互通

- 建構於 `dsh-table-ingest` 之上，可與 `dsh-labor-contract`、`dsh-attendance-check` 與 `dsh-finclose-workbench` 搭配用於薪酬與月結複核。
- 完整外掛目錄請見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 依序執行 `typecheck`、`vitest`、引文檢查、README 同步檢查、自包含檢查與鎖檔檢查。採用 [Apache License 2.0](LICENSE) 授權；社群維護，與 DeepSeek 官方無關。
