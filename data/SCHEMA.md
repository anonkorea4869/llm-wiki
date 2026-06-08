---
title: 위키 스키마 & 작성·답변 규약
type: schema
updated: 2026-06-08
---

# SCHEMA — LLM Wiki 규약

이 문서는 **(a) 사람이 위키를 어떻게 작성하는지**와 **(b) LLM이 위키를 어떻게 읽고 답하는지**의 단일 규약이다.
백엔드는 이 파일을 LLM 시스템 프롬프트에 주입한다. 위키 본문은 디스크 위 마크다운이며 DB에 본문을 저장하지 않는다.

## 1. 디렉토리 구조

```
data/
├── SCHEMA.md                       # 이 파일 — 작성·답변 규약 (시스템의 심장)
├── index.md                        # 카탈로그 — 백엔드가 frontmatter를 모아 자동 생성 (사람이 쓰지 않음)
├── modules/<module>/
│   ├── raw/<source>.md             # 불변 원본 참고자료 (사람·LLM 모두 수정 금지, 인용 전용)
│   ├── overview.md                 # [신입]    모듈 소개·목적·핵심개념
│   ├── interface.md                # [개발자]  다른 모듈과의 연계·API 계약·의존성
│   ├── guide.md                    # [엔지니어] 설정·셋업·운영·트러블슈팅
│   ├── features/<feature>.md       # [개발자]  기능별 상세 (0개 이상)
│   └── cases/<case>.md             # [엔지니어] 고객사 문제 해결 사례 (0개 이상)
└── _shared/
    ├── raw/<source>.md             # 모듈 공통 불변 참고자료
    ├── overview.md                 # 시스템 전체 지도 / 모듈 연계 큰그림
    └── concepts/<concept>.md       # 공통 개념·패턴·용어집
```

`data/` 위치는 환경변수 `WIKI_DATA_DIR`로 지정한다.

## 2. 페이지 타입

| 파일 (모듈마다 동일) | type | 대상(audience) | 작성자 | 내용 |
|---|---|---|---|---|
| `overview.md` | `overview` | `newcomer` | 사람 | 모듈이 무엇·왜 존재, 핵심 개념, 빠른 시작 |
| `interface.md` | `interface` | `developer` | 사람 | 다른 모듈과의 연계, 의존성, API 계약, `[[모듈]]` 링크 |
| `guide.md` | `guide` | `engineer` | 사람 | 설정·셋업·운영·트러블슈팅 |
| `features/<feature>.md` | `feature` | `developer` | 개발자 | 기능별 상세 문서 |
| `cases/<case>.md` | `case` | `engineer` | 엔지니어 | 고객사에서 발생한 문제의 해결 과정 |
| `_shared/concepts/<concept>.md` | `concept` | (무관) | 사람 | 공통 개념·용어 |

- 모듈 표준 3종(`overview`/`interface`/`guide`)은 **모든 모듈에 동일하게 존재**한다.
- `features/`·`cases/`는 0개 이상.

## 3. Frontmatter (YAML, 모든 위키 페이지 필수)

```yaml
---
type: overview          # overview|interface|guide|feature|case|concept
module: payments        # 모듈 페이지 필수. _shared 페이지는 생략
audience: newcomer      # newcomer|developer|engineer
title: 결제 개요
owners: [hong]          # 담당자 핸들
status: draft           # draft(작성중)|review(검토중)|stable(안정)
tags: [payment, pg]
updated: 2026-06-08
aliases: [결제, 페이먼츠]
---
```

- **필수 필드**: `type`, `title`, `audience`, `updated`. 모듈 페이지는 `module`도 필수.
- 선택 필드: `owners`, `status`, `tags`, `aliases`.
- `raw/` 안 파일은 위키 페이지가 아니므로 이 frontmatter 규약을 강제하지 않는다(제목 정도만).

## 4. 컨벤션

- **상호링크**: `[[모듈명]]` · `[[개념]]` · `[[모듈/페이지]]` 위키링크. `interface.md`에서 모듈 간 연계를 적극 링크한다.
- **인용/출처**: 위키의 사실 주장은 근거(raw 파일·코드·외부 문서)를 표기한다. 출처는 `data/` 루트 기준 전체 경로로 적는다. 예: `(출처: modules/payments/raw/pg-webhook-spec.md)`.
- **명명 규칙**: 파일·폴더는 kebab-case. 모듈 폴더명 = 모듈 식별자. 표시 제목은 frontmatter `title`.
- **raw 불변**: `raw/` 파일은 참고·인용 전용. 사람도 LLM도 위키처럼 고치지 않는다.

## 5. LLM 동작 규약 (v1 = 질의응답만)

LLM은 위키와 raw를 **읽기 전용**으로 조회해 질문에 답한다. v1에서는 위키를 직접 수정하지 않는다(작성 보조·점검은 Phase 3).

**절차**
1. 질문의 의도와 페르소나를 파악한다 — 신입("X가 뭐야") · 개발자("X·Y 연동/API") · 엔지니어("X 에러/장애 Z").
2. 카탈로그(`index.md`)로 관련 모듈·페이지를 탐색한다.
3. 드릴다운한다 — 페르소나에 맞는 페이지를 우선 읽고(신입→`overview`, 개발자→`interface`·`features`, 엔지니어→`guide`·`cases`), 필요하면 `raw`까지 확인한다.
4. **인용 포함 답변**을 작성한다 — 모든 사실 주장에 출처 페이지/raw 경로를 표기한다.

**인용 형식**: 문장 끝 또는 답변 하단에 `(출처: modules/payments/guide.md)` 형태로 **`data/` 루트 기준 전체 경로**(`modules/<module>/….md` 또는 `_shared/….md`, raw 포함)를 명시한다. 위키 페이지와 raw 모두 인용 대상이다.

**근거 없음 처리**: 위키·raw에 근거가 없으면 **추측하지 말고** 모른다고 답하고, 어떤 페이지가 비어 있는지(작성이 필요한지) 알린다.
