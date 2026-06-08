---
type: feature
module: payments
audience: developer
title: 환불
owners: [kim-jisoo]
status: stable
tags: [payment, refund, cancel]
aliases: [환불, 취소]
updated: 2026-06-08
---

# 환불

## 개요

환불은 완료된 결제를 전액 또는 부분 취소하고, [[ledger]] 원장에 역분개를 기록하는 기능이다.

## API

```
POST /v1/payments/{payment_id}/refund
Authorization: Bearer <token>

{
  "amount": 5000,          // 생략 시 전액 환불
  "reason": "고객 요청",
  "idempotency_key": "idem_refund_..."   // 필수
}
```

- 성공: `200 OK` + `{ "refund_id": "ref_...", "status": "pending" }`
- 실패: `409 Conflict` (결제 상태가 `completed`가 아님) / `422` (환불 금액 초과)

## 처리 흐름

1. 요청 수신 → 멱등 키 검사 ([[idempotency]] 규칙 적용)
2. `payment.status == completed` 검증
3. PG `POST /cancel` 호출 (출처: modules/payments/raw/pg-webhook-spec.md §5)
4. PG 웹훅 `payment.refunded` 수신 후 상태를 `refunded` 로 갱신
5. [[ledger]]에 역분개 기록, [[notification]]에 `payment.refunded` 이벤트 발행

## 제약

- PG별 부분환불 지원 여부가 다름 (출처: modules/payments/raw/pg-webhook-spec.md §5.2)
- 결제 후 180일 초과 건은 PG 정책상 환불 불가
- 이미 환불된 건의 중복 요청: 멱등 키가 동일하면 기존 결과 반환, 다른 키면 `409`
