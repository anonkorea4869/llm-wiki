---
type: guide
module: payments
audience: engineer
title: 결제 모듈 운영 가이드
owners: [park-minho]
status: stable
tags: [payment, ops, config, troubleshooting]
updated: 2026-06-08
---

# 결제 모듈 운영 가이드

## 환경변수

| 변수 | 설명 | 예시 |
|---|---|---|
| `PG_SECRET_KEY` | PG API 시크릿 키 | `test_sk_...` (샌드박스) |
| `PG_WEBHOOK_SECRET` | 웹훅 서명 검증 시크릿 | 32자 랜덤 문자열 |
| `PAYMENT_TIMEOUT_SEC` | PG 응답 대기 제한 (기본 30) | `30` |
| `IDEMPOTENCY_TTL_SEC` | 멱등 키 캐시 유효 기간 (기본 86400) | `86400` |

## 배포 시 체크리스트

1. `PG_SECRET_KEY`가 프로덕션 키로 교체됐는지 확인
2. PG 콘솔에서 웹훅 URL이 `https://<host>/webhooks/pg` 로 등록됐는지 확인
3. 웹훅 서명 검증 ON 상태인지 확인 (출처: modules/payments/raw/pg-webhook-spec.md §3)
4. Redis 멱등 키 캐시가 정상 동작하는지 확인

## 트러블슈팅

### 웹훅이 수신되지 않음

- PG 콘솔 > 웹훅 전송 이력에서 HTTP 응답 코드 확인
- `POST /webhooks/pg` 가 방화벽에서 열려 있는지 확인
- 서명 검증 실패 시 로그에 `webhook signature mismatch` 출력 → `PG_WEBHOOK_SECRET` 재확인

### 이중청구 의심

이중청구 처리 사례는 [[payments/cases/double-charge]] 참조.

### 환불 실패

- PG 측 부분환불 불가 카드인지 확인 (출처: modules/payments/raw/pg-webhook-spec.md §5)
- `payment.status`가 `completed`인지 확인 — 다른 상태에서는 환불 API가 `409` 반환

## 모니터링

- 결제 성공률: `payment_completed_total / payment_requested_total` — 99% 이하 시 알람
- 웹훅 처리 지연: `pg_webhook_processing_p99` — 5s 초과 시 알람
