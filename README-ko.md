# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 로컬 읽기 전용 감사 · 네트워크 호출 없음 · 모델 호출 없음

![dsh-payroll-audit 도구 결과 카드 스크린샷](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## 개요

`dsh-payroll-audit`은 DeepSeek Harness용 로컬 급여 대장 감사 플러그인입니다. `dsh-table-ingest`로 `.xlsx`, `.xlsm`, `.csv` 급여표를 읽고 공개된 베이징·상하이 사회보험·주택공적금·개인소득세 매개변수에 따라 납부 기준 상하한, 요율, 보험 항목, 총지급·실수령 정합성, 누적 원천징수 소득세를 행 단위로 검증하며, 영향 금액·근거 조항 인용·미검증 항목(`미검증 ≠ 준수`)이 포함된 4상태 보고서를 출력합니다.

## 빠른 시작

1. 플러그인을 설치합니다:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# 예: dsh plugin --profile web add dsh-payroll-audit
```

### 설치 후 첫 프롬프트 예시

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(내장 샘플: `samples/quickstart/input/payroll-2026-07.csv`)*

2. 최소 설정(`cordis.patch.yml`, 기본값은 베이징 2026-07 규칙):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. 내장된 3행 베이징 2026-07 샘플로 검증합니다:

```sh
node samples/quickstart/run.mjs --check
```

제거: `dsh plugin --profile web remove dsh-payroll-audit`.

## 핵심 기능

- **4상태 행 판정**: 각 행을 `fail`, `review`, `pass_with_gaps`, `pass`로 분류하며, 비활성화되거나 건너뛴 규칙이 있으면 해당 행의 최고 판정을 `pass_with_gaps`로 제한해 누락 데이터가 준수로 오인되지 않게 합니다.
- **데이터 기반 규칙 팩 및 화이트리스트 AST**: 베이징(`rules/payroll-bj-2026.yaml`, 17개 규칙 / 28개 파생 열)과 상하이(`rules/payroll-sh-2026.yaml`, 7개 규칙) 팩을 내장하고 `eval` 없는 샌드박스 산술 AST(`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`)로 평가합니다.
- **유효 기간 및 매개변수 공백 투명화**: `valid_from`/`valid_to` 범위에서 매개변수를 해석하며 누락 또는 `pending` 값은 0이 아닌 null로 처리해 종속 규칙을 해제 조건과 함께 `disabled_rules`로 이동합니다.
- **영향 금액 및 검증 가능한 인용**: 각 발견 항목에 금액 영향과 `cite`(`check:citations` 검증)를 첨부해 시 고시 및 국가세무총국 2018년 제61호 공고를 참조합니다.

## 동작 방식

![dsh-payroll-audit 워크플로 다이어그램](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit`이 `dsh-table-ingest`로 급여표를 로드하고 선택한 도시의 규칙·매개변수 팩으로 파생 열과 규칙을 평가한 뒤, 미검증 항목·매개변수 공백·행별 차이 순으로 Markdown 보고서를 렌더링합니다.

![dsh-payroll-audit quickstart 터미널 출력](docs/assets/quickstart.png)

## 명령, 도구 및 UI

슬래시 명령, 웹 라우트, 클라이언트 UI 슬롯이 없는 호스트 전용 도구 플러그인으로 읽기 전용 도구 1개를 등록합니다:

| 도구 | 위험 등급 | 설명 |
|---|---|---|
| `payroll_audit` | R0 읽기 전용 | 도시 규칙·매개변수 팩으로 급여표를 감사하고 4상태 Markdown 보고서를 출력 |

매개변수와 입력 열 목록은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 설정

`cordis.yml` 또는 `cordis.patch.yml`에서 `timeoutMs`(기본 `120000`), `rulePackFile`(기본 `rules/payroll-bj-2026.yaml`), `paramsFile`(기본 `rules/params-110000.yaml`)을 설정합니다. 상하이로 전환하려면 `rules/payroll-sh-2026.yaml`과 `rules/params-310000.yaml`을 지정하세요. 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 보안 경계, 권한 및 알려진 제한 사항

- **읽기 전용 및 오프라인**: 지정된 표만 읽고 원본 수정, 캐시, 네트워크 요청, 모델 호출을 수행하지 않습니다. 도구 출력이 DSH 세션 기록에 남으므로 실제 급여표 제출 전 조직의 데이터 분류 정책을 확인하세요.
- **도시 및 기간 범위**: `2026-07` 발효 베이징(`110000`)과 상하이(`310000`) 매개변수를 포함합니다. 1차 출처 요율이 없는 규칙(베이징 3건, 상하이 4건)은 비활성화되어 명시됩니다.
- **감사 범위**: 허용 오차 `1.00` CNY(`round_half_up_to_fen`). 산술 및 필드 일관성만 확인하며 수정 급여표, 신고서 또는 공식 컴플라이언스 판정을 생성하지 않습니다.

## 호환성

| 항목 | 요구 사항 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 런타임 의존성 | `dsh-table-ingest ^0.2.1` |
| 입력 형식 | `.xlsx` / `.xlsm` / `.csv` (`period` 열이 없으면 `period` 인자 전달 필요) |

## 확장 및 고급 사용법

- **호출별 도시 전환**: 프로필 기본값을 바꾸지 않고 `payroll_audit` 호출 시 `rulePackFile`과 `paramsFile`을 재정의해 상하이 또는 사용자 지정 도시 팩을 검증할 수 있습니다.
- **사용자 지정 도시 매개변수 팩**: `rules/params-110000.yaml`(`valid_from`/`valid_to`, `next_review_by`, 인용 포함) 형식으로 새 YAML을 작성해 동일 엔진을 재사용할 수 있습니다.

## FAQ

**누락된 매개변수는 0으로 계산되나요?**  
아니요. `pending`이거나 `valid_from`/`valid_to` 기간 밖의 값은 null로 처리되며, 종속 규칙은 `disabled_rules` 또는 `skipped`로 이동해 해당 행이 최대 `pass_with_gaps`로 판정됩니다.

**스프레드시트에 `period` 열이 없으면 어떻게 하나요?**  
도구 호출 시 `period`(예: `2026-07`)를 명시적으로 전달하세요. 둘 다 없으면 즉시 오류를 반환합니다.

**실행 오버헤드는 어느 정도인가요?**  
네트워크나 LLM 호출 없는 순수 로컬 산술 계산이므로 수백 행의 급여표도 기본 `120000` ms 제한 내에 빠르게 완료됩니다.

## 생태계 및 상호운용성

- `dsh-table-ingest` 기반이며 HR·월말 결산 워크플로에서 `dsh-labor-contract`, `dsh-attendance-check`, `dsh-finclose-workbench`와 함께 활용할 수 있습니다.
- 전체 카탈로그는 [docs/family.md](docs/family.md)를 확인하세요.

## 개발 및 라이선스

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check`는 `typecheck`, `vitest`, 인용 검증, README 동기화 검증, 자체 포함 검증, 락파일 검증을 실행합니다. [Apache License 2.0](LICENSE) 라이선스의 커뮤니티 플러그인입니다.
