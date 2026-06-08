---
type: interface
module: payments
audience: developer
title: 결제 모듈 인터페이스
owners: [kim-jisoo]
status: stable
tags: [payment, api, interface, pg]
updated: 2026-06-08
---

# 결제 모듈 인터페이스

## 의존 모듈

| 방향 | 모듈 | 계약 |
|---|---|---|
| 인바운드 | [[auth]] | 결제 요청 시 `Authorization: Bearer <token>` 검증을 auth에 위임 |
| 아웃바운드 | [[ledger]] | 결제 완료·환불 시 `POST /ledger/entries` 로 원장 기록 전달 |
| 아웃바운드 | [[notification]] | 결제 완료·실패 시 이벤트 발행 → notification이 영수증·알림 발송 |
| 외부 | PG(토스페이먼츠) | REST API + 웹훅 비동기 수신 (출처: modules/payments/raw/pg-webhook-spec.md) |

## 공개 API

### 결제 요청

```
POST /v1/payments
Authorization: Bearer <token>

{
  "order_id": "ord_abc123",
  "amount": 15000,
  "currency": "KRW",
  "method": "card",
  "idempotency_key": "idem_xyz789"   // 필수 — [[idempotency]] 참조
}
```

응답: `202 Accepted` + `{ "payment_id": "pay_..." }`. PG 처리는 비동기이며 결과는 웹훅으로 수신한다.

### 결제 조회

```
GET /v1/payments/{payment_id}
```

### 환불 요청

상세 동작은 [[payments/features/refund]] 참조.

```
POST /v1/payments/{payment_id}/refund
```

## 이벤트 발행

payments는 아래 도메인 이벤트를 내부 메시지 버스에 발행한다. [[notification]]은 이 이벤트를 구독한다.

| 이벤트 | 발생 시점 |
|---|---|
| `payment.completed` | PG 웹훅 승인 수신 후 |
| `payment.failed` | PG 웹훅 실패/시간 초과 |
| `payment.refunded` | 환불 완료 후 |

## 멱등성 보장

모든 `POST` 엔드포인트는 `idempotency_key` 를 요구한다. 중복 요청 처리 방식은 [[idempotency]] 공통 개념을 따른다.
