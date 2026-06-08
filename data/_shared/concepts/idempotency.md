---
type: concept
audience: developer
title: 멱등성 (Idempotency)
owners: [arch-team]
status: stable
tags: [idempotency, api, reliability]
aliases: [멱등, 멱등성, idempotency]
updated: 2026-06-08
---

# 멱등성 (Idempotency)

## 개념

동일한 요청을 여러 번 수행해도 결과가 달라지지 않는 성질. 네트워크 타임아웃·재시도 환경에서 이중 처리를 방지하기 위해 필수적으로 적용한다.

## 이 시스템에서의 구현 규칙

1. **클라이언트**는 쓰기 요청(POST/PATCH)마다 고유한 `idempotency_key`를 생성해 헤더 또는 바디에 포함한다.
2. **재시도 시 반드시 동일한 키를 사용**한다. 키가 달라지면 서버는 새 요청으로 인식한다.
3. **서버**는 수신한 키를 캐시(Redis 등)에 TTL과 함께 저장하고, 동일 키의 두 번째 요청에는 첫 번째 응답을 그대로 반환한다.
4. TTL 이후에는 캐시가 만료되므로 동일 키 재사용이 불가 — 새 키를 발급해야 한다.

## 적용 모듈

- [[payments]] — 결제 요청·환불 모두 `idempotency_key` 필수 (출처: modules/payments/interface.md)
- 기타 쓰기 API를 제공하는 모든 모듈에 동일 규칙 적용 권고

## 장애 사례

멱등 키를 잘못 구현해 이중청구가 발생한 사례: [[payments/cases/double-charge]]

## 키 생성 권장 방식

```
idem_{domain}_{uuid_v4}
예) idem_payment_f47ac10b-58cc-4372-a567-0e02b2c3d479
```

UUID v4 사용 권장. 타임스탬프 단독 사용은 충돌 위험이 있어 금지.
