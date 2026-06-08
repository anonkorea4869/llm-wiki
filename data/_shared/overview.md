---
type: overview
audience: newcomer
title: 시스템 전체 지도
owners: [arch-team]
status: stable
tags: [architecture, modules, overview]
aliases: [전체구조, 시스템맵]
updated: 2026-06-08
---

# 시스템 전체 지도

## 모듈 구성

이 시스템은 도메인별로 독립된 모듈로 구성된다. 각 모듈은 자체 API를 공개하고 이벤트 버스로 연계한다.

| 모듈 | 역할 |
|---|---|
| [[auth]] | 사용자 인증·인가, 토큰 발급·검증 |
| [[payments]] | 결제 수납·취소·환불, PG 연동 |
| [[ledger]] | 수입·지출 원장 기록, 정산 |
| [[notification]] | 이메일·SMS·푸시 알림 발송 |
| [[orders]] | 주문 생성·상태 관리 |

## 주요 연계 흐름

```
[고객]
  │ 구매
  ▼
[orders] ──주문 생성──▶ [payments] ──결제 완료 이벤트──▶ [notification]
                              │
                              ▼
                          [ledger]   ←── 원장 기록
```

[[payments]]는 [[auth]]로 요청을 인증하고, 완료 후 [[ledger]]와 [[notification]]에 결과를 전달한다. 상세 계약은 [[payments/interface]] 참조.

## 공통 개념

시스템 전반에서 공유하는 설계 패턴·용어는 `_shared/concepts/` 아래 관리한다.

- [[idempotency]] — 멱등성: 중복 요청을 안전하게 처리하는 패턴. [[payments]] 등 모든 쓰기 API에 적용.
