# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · ローカル読み取り専用監査・ネットワーク通信なし・モデル呼び出しなし

![dsh-payroll-audit ツール結果カード画面](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## 概要

`dsh-payroll-audit` は DeepSeek Harness 向けのローカル給与計算監査プラグインです。`dsh-table-ingest` 経由で `.xlsx`・`.xlsm`・`.csv` 給与表を読み込み、公開済みの北京・上海の社会保険・住宅積立金・個人所得税パラメータに基づいて拠出基数上下限、料率、保険構成、総支給・手取り整合、累計源泉徴収税を行単位で検証し、影響金額・法令引用・未検証項目（`未検証 ≠ 適合`）を含む4状態レポートを出力します。

## クイックスタート

1. プラグインをインストールします：

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# 例：dsh plugin --profile web add dsh-payroll-audit
```

### インストール後の最初のプロンプト例

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(同梱サンプル：`samples/quickstart/input/payroll-2026-07.csv`)*

2. 最小設定（`cordis.patch.yml`、既定で北京 2026-07 ルールを使用）：

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. 同梱の 3 行北京 2026-07 サンプルで検証します：

```sh
node samples/quickstart/run.mjs --check
```

アンインストール：`dsh plugin --profile web remove dsh-payroll-audit`。

## 主な機能

- **4 状態の行判定**：各行を `fail`・`review`・`pass_with_gaps`・`pass` に分類し、無効化またはスキップされたルールがある行は上限を `pass_with_gaps` として未検証を適合扱いしません。
- **データ駆動ルールパック＆ホワイトリスト AST**：北京（`rules/payroll-bj-2026.yaml`、17 ルール / 28 派生列）と上海（`rules/payroll-sh-2026.yaml`、7 ルール）を同梱し、`eval` なしのサンドボックス算術 AST（`round`、`min`、`max`、`nz`、`sum`、`abs`、`bracket_rate`）で評価します。
- **有効期間とパラメータ欠落の可視化**：`valid_from`/`valid_to` 期間内でパラメータを解決し、欠落や `pending` は 0 ではなく null として扱い、依存ルールを解除条件付きで `disabled_rules` に移します。
- **影響金額と検証可能な引用**：各検出結果に影響金額と `cite`（`check:citations` 検証済み）を付与し、自治体公告や国家税務総局 2018 年第 61 号公告を参照します。

## 仕組み

![dsh-payroll-audit ワークフロー図](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` が `dsh-table-ingest` で給与表を読み込み、選択都市のルール・パラメータパックで派生列とルールを評価し、未検証項目・パラメータ欠落・行別差異の順に Markdown レポートを生成します。

![dsh-payroll-audit quickstart ターミナル出力](docs/assets/quickstart.png)

## コマンド・ツール・UI

Host 専用ツールプラグインであり、スラッシュコマンド・Web ルート・UI スロットはなく、読み取り専用ツールを 1 つ登録します：

| ツール | リスクレベル | 説明 |
|---|---|---|
| `payroll_audit` | R0 読み取り専用 | 都市ルール・パラメータパックで給与表を監査し、4 状態 Markdown レポートを出力 |

パラメータと入力列一覧は [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

`cordis.yml` または `cordis.patch.yml` で `timeoutMs`（既定 `120000`）、`rulePackFile`（既定 `rules/payroll-bj-2026.yaml`）、`paramsFile`（既定 `rules/params-110000.yaml`）を設定します。上海へ切り替えるには `rules/payroll-sh-2026.yaml` と `rules/params-310000.yaml` を指定します。詳細は [docs/configuration.md](docs/configuration.md) をご覧ください。

## セキュリティ境界・権限・既知の制限

- **読み取り専用＆完全オフライン**：指定表のみを読み取り、書き戻し・キャッシュ・ネットワーク通信・モデル呼び出しを行いません。なお出力テキストは DSH セッション履歴に入るため、実給与表の投入前に社内のデータ分類方針を確認してください。
- **対象都市・期間**：`2026-07` 発効の北京（`110000`）と上海（`310000`）パラメータを同梱。一次情報料率が未取得のルール（北京 3 件、上海 4 件）は無効化され明示されます。
- **監査範囲**：許容差 `1.00` CNY（`round_half_up_to_fen`）。算術と項目整合性のみ検証し、修正済み給与表・申告書・公式コンプライアンス判断は生成しません。

## 互換性

| 項目 | 要件 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| ランタイム依存 | `dsh-table-ingest ^0.2.1` |
| 入力形式 | `.xlsx` / `.xlsm` / `.csv`（`period` 列がない場合は引数 `period` を明示指定） |

## 拡張と高度な使い方

- **呼び出し単位の都市切替**：プロファイル設定を変えずに `payroll_audit` 呼び出し時へ `rulePackFile` と `paramsFile` を渡して上海や独自都市パックを検証できます。
- **カスタム都市パラメータ**：`rules/params-110000.yaml`（`valid_from`/`valid_to`、`next_review_by`、引用付き）にならって新都市 YAML を作成し同一エンジンを再利用できます。

## FAQ

**欠落パラメータは 0 として計算されますか？**  
いいえ。`pending` または有効期間外の項目は null となり、依存ルールは `disabled_rules` または `skipped` に移され、行判定は最大 `pass_with_gaps` となります。

**給与表に `period` 列がない場合はどうしますか？**  
ツール呼び出し時に `period`（例：`2026-07`）を明示指定してください。両方欠落すると即座にエラーを返します。

**実行負荷はどの程度ですか？**  
ネットワークや LLM 呼び出しなしの純粋ローカル演算であり、数百行の給与表でも既定の `120000` ms 以内に十分完了します。

## エコシステムと相互運用

- `dsh-table-ingest` を基盤とし、`dsh-labor-contract`、`dsh-attendance-check`、`dsh-finclose-workbench` と連携できます。
- 全カタログは [docs/family.md](docs/family.md) をご覧ください。

## 開発とライセンス

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` は `typecheck`、`vitest`、引文検証、README 同期検証、自己完結検証、ロックファイル検証を実行します。[Apache License 2.0](LICENSE) ライセンスのコミュニティプラグインです。
