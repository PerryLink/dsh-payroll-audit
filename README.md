# dsh-payroll-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 仅本地只读核对、无网络请求、无模型调用
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**4,926**（2026-10-23 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-23:2026-12-21/dsh-payroll-audit)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

![dsh-payroll-audit 工具结果卡片截图](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## 简介

`dsh-payroll-audit` 是面向 DeepSeek Harness 的本地算薪核对插件。它通过 `dsh-table-ingest` 读取 `.xlsx`、`.xlsm` 或 `.csv` 工资表，依据已公开的北京/上海社保、公积金与个税参数逐行核对缴费基数上下限、费率、险种、应发实发勾稽及累计预扣个税，输出带 `reason_code`、影响金额与条款引文的四态核验报告，并将未取得参数的规则显式列为未核验项（`未核验 ≠ 合规`）。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# 例如：dsh plugin --profile web add dsh-payroll-audit
```

### 装完后第一句试试

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(自带样例路径：`samples/quickstart/input/payroll-2026-07.csv`，零准备直接可测)*


2. 最小配置（`cordis.patch.yml`，默认使用北京 2026-07 规则包）：

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. 运行随包样例验证（3 行北京 2026-07 工资表）：

```sh
node samples/quickstart/run.mjs --check
```

卸载命令：`dsh plugin --profile web remove dsh-payroll-audit`。

**首跑对话示例**：*「用 `dsh-payroll-audit` 按北京 2026-07 规则包核验随包 3 行工资表样例，列出每行四态判定（`fail` / `review` / `pass_with_gaps` / `pass`）与异常原因。」*


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **逐行四态判定阶梯**：区分 `fail`、`review`、`pass_with_gaps` 与 `pass`。只要存在未执行规则或参数缺口，该行最高为 `pass_with_gaps`，绝不将未查验渲染为合规。
- **数据驱动规则包与白名单表达式**：内置北京（`rules/payroll-bj-2026.yaml`，17 条规则、28 个派生列）与上海（`rules/payroll-sh-2026.yaml`，7 条规则）规则包；派生列采用无 `eval` 的白名单 AST 算术求值（`round`、`min`、`max`、`nz`、`sum`、`abs`、`bracket_rate`）。
- **生效窗口与参数缺口透明化**：参数按 `valid_from` / `valid_to` 生效窗口解析，窗口外或标记 `pending` 的参数解析为空而非 0，对应规则自动转入 `disabled_rules` 并在报告中列出解封条件。
- **影响金额与可核引文**：每条命中差异均给出影响金额与 `cite` 条款引文（如北京/上海社保公积金基数与国税总局 2018 年第 61 号公告累计预扣公式），引文完整性受 `check:citations` 门禁校验。

## 工作原理

![dsh-payroll-audit 核对流程图](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` 经 `dsh-table-ingest` 读取工资表并加载指定城市的规则包与参数文件，先在白名单 AST 引擎中计算派生列，再逐行评估规则与覆盖率，按「未核验项 → 参数缺口 → 差异明细」顺序输出结构化结果与 Markdown 报告。

![dsh-payroll-audit quickstart 终端输出](docs/assets/quickstart.png)

## 命令、工具与界面

本插件为纯 Host 工具插件，不注册斜杠命令、Web 路由或客户端 UI 面板，仅注册 1 个只读工具：

| 工具 | 风险级别 | 说明 |
|---|---|---|
| `payroll_audit` | R0 只读 | 按城市规则包与官方参数文件逐行核对工资表并输出四态核验报告 |

完整参数与工资表字段清单见 [docs/configuration.md](docs/configuration.md)。

## 配置

支持通过 `cordis.yml` / `cordis.patch.yml` 配置 `timeoutMs`（默认 `120000`）、`rulePackFile`（默认 `rules/payroll-bj-2026.yaml`）与 `paramsFile`（默认 `rules/params-110000.yaml`）；切换上海只需指向 `rules/payroll-sh-2026.yaml` 与 `rules/params-310000.yaml`。完整配置表与单次覆盖参数见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **只读与零外联**：仅读取调用时指定的工资表，不写回原件、不建缓存、不联网、不调用模型；注意工具返回的报告文本会进入 DSH 会话记录，请按数据分级决定是否提交真实工资表。
- **城市与期间范围**：目前内置北京（`110000`）与上海（`310000`）2026-07 起参数；医疗、生育、工伤行业档次、最低工资等未取得一手费率的规则（北京 3 条、上海 4 条）默认停用并在报告中披露。
- **核对边界**：金额容差 `1.00` 元（四舍五入至分）；仅做算术与字段一致性核对，不生成更正工资表或申报文件，不替代社保经办机构核定，也不构成税务或劳动合规意见。

## 兼容性

| 维度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 运行时依赖 | `dsh-table-ingest ^0.2.1` |
| 输入格式 | `.xlsx` / `.xlsm` / `.csv`（无 `period` 列时须显式传 `period`） |

## 扩展与进阶

- **单次调用切换城市**：无需修改 profile 配置，调用 `payroll_audit` 时传入 `rulePackFile` 与 `paramsFile` 即可临时按上海或其他自定义城市规则包核对。
- **扩展自定义城市参数**：参考 `rules/params-110000.yaml` 编写新城市参数文件（含 `valid_from` / `valid_to`、`next_review_by` 与条款出处），即可复用同一核对引擎。

## FAQ

**参数没取到时会按 0 计算吗？**  
不会。参数文件中标记为 `pending` 或超出 `valid_from`/`valid_to` 窗口的值均解析为空，相关规则转入 `disabled_rules` 或 `skipped`，并在报告「未核验项」中列出，该行最高判定为 `pass_with_gaps`。

**工资表里没有 `period` 列怎么办？**  
调用 `payroll_audit` 时显式传入 `period`（如 `2026-07`）即可；若表内无该列且未传参，工具会直接报错提示补齐。

**性能开销如何？**  
全部为本地白名单算术求值，无网络与模型调用。数百行工资表通常远低于默认 `120000` 毫秒超时预算。

## 生态与互操作

- 依赖 [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) 读取多格式表格，可与 [dsh-labor-contract](https://github.com/PerryLink/dsh-labor-contract)、[dsh-attendance-check](https://github.com/PerryLink/dsh-attendance-check)、[dsh-finclose-workbench](https://github.com/PerryLink/dsh-finclose-workbench) 组合用于薪酬与财务月结复核。
- 完整 99 个 PerryLink DSH 插件目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 依次执行 `typecheck`、`vitest`、引文校验、README 同步检查、自包含校验与锁文件校验。本项目采用 [Apache License 2.0](LICENSE) 开源，社区维护，与 DeepSeek 官方无关。

<!-- automd:footer -->
<!-- /automd:footer -->
