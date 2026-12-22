# `dsh-payroll-audit` 配置与参考手册

本文档汇总 `dsh-payroll-audit` 的 Schemastery 配置键、`payroll_audit` 工具参数、工资表输入字段与内置规则包说明。

## 1. Schemastery 插件配置（`src/config.ts`）

在 `cordis.patch.yml` 或 `cordis.yml` 中配置；两个路径键相对包根解析，按 `id` 覆盖时会替换整段配置，请保留所需字段。

| 配置键 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `timeoutMs` | `number` | `120000` | `payroll_audit` 工具单次调用超时预算（毫秒） |
| `rulePackFile` | `string` | `rules/payroll-bj-2026.yaml` | 规则包路径；切换上海使用 `rules/payroll-sh-2026.yaml` |
| `paramsFile` | `string` | `rules/params-110000.yaml` | 官方参数文件路径；上海对应 `rules/params-310000.yaml` |

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
      config:
        rulePackFile: rules/payroll-sh-2026.yaml
        paramsFile: rules/params-310000.yaml
        timeoutMs: 120000
```

## 2. 工具参数（`payroll_audit`）

| 参数 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `file` | 是 | — | 工资表绝对路径（`.xlsx` / `.xlsm` / `.csv`，经 `dsh-table-ingest` 读取） |
| `period` | 否 | 工资表 `period` 列 | 工资所属期（如 `2026-07`）；表内无 `period` 列时必填 |
| `rulePackFile` | 否 | 插件配置 `rulePackFile` | 单次调用覆盖默认规则包 |
| `paramsFile` | 否 | 插件配置 `paramsFile` | 单次调用覆盖默认参数文件 |

## 3. 工资表输入字段参考

工资表为一人一行的二维表，常见字段如下：

| 字段 | 说明 |
|---|---|
| `period` | 所属期（如 `2026-07`），用于匹配 `valid_from` / `valid_to` 生效窗口 |
| `base_declared` | 申报缴费基数（元/月） |
| `gross_pay` / `net_pay` | 应发工资与实发工资 |
| `employer_pension` / `employee_pension` | 单位与个人实际缴纳养老保险 |
| `ee_unemployment` / `ee_medical` / `ee_hf` | 个人侧失业保险、医疗保险与住房公积金 |
| `hf_base` / `hf_employer_rate` / `hf_employee_rate` | 公积金缴费基数与单位/个人比例 |
| `insurance_set` | 参保险种集合（逗号分隔） |
| `person_type` | 可选（如 `rehired_retiree`、`intern`），影响基数规则适用范围 |
| `iit_withheld` / `cum_*` / `overtime_*` / `prior_base` | 个税累计预扣、加班与补差核对字段（按需读取） |
| `child_count` | 可选，决定子女教育专项附加扣除合计上限（默认按 1 人） |

## 4. 四态判定与内置城市规则包

- **四态判定阶梯**：`fail`（存在差异）→ `review`（需人工复核）→ `pass_with_gaps`（已核验项无差异但存在未执行规则或参数缺口）→ `pass`（全部规则执行且无差异）。只要存在 `disabled_rules` 或 `skipped`，该行最高为 `pass_with_gaps`。
- **北京（`110000`）**：`rules/payroll-bj-2026.yaml`（17 条规则、28 个派生列，停用 3 条待核实规则），2026-07 起社保基数 7,270–36,348 元，公积金 5%–12%（基数 2,540–36,348 元）。
- **上海（`310000`）**：`rules/payroll-sh-2026.yaml`（7 条规则，停用 4 条待核实规则），2026-07 起社保基数 7,546–37,731 元，公积金 5%–7%（补充公积金 1%–5%）。
- **数值口径**：金额容差 `1.00` 元，四舍五入至分（`round_half_up_to_fen`）；参数文件附带 `next_review_by` 复核截止日。
