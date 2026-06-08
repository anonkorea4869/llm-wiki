---
type: case
module: payments
audience: engineer
title: 고객사 이중청구 장애 해결 사례
owners: [park-minho, kim-jisoo]
status: stable
tags: [payment, incident, idempotency, double-charge]
updated: 2026-06-08
---

# 고객사 이중청구 장애 해결 사례

## 발생 일시

2026-04-11 14:23 KST

## 증상

A사 고객 3명에게 동일 주문에 대해 카드 결제가 2회 청구됨. 고객센터 인입 후 인지.

## 원인 분석

1. A사 클라이언트가 네트워크 타임아웃(30s) 발생 시 동일 요청을 **다른 `idempotency_key`** 로 재시도하도록 구현돼 있었음
2. payments 서버는 두 요청을 별개로 인식해 각각 PG에 승인 요청
3. 두 건 모두 PG 승인 완료 → 이중청구 발생

멱등 키를 올바르게 재사용했다면 두 번째 요청은 첫 번째 결과를 그대로 반환했을 것 ([[idempotency]] 참조).

## 조치

| 단계 | 내용 |
|---|---|
| 즉시 | 영향받은 3건 수동 환불 처리 (PG 콘솔 직접 취소) |
| 단기 | A사에 재시도 시 동일 `idempotency_key` 사용 필수 안내, 연동 문서 보강 |
| 중기 | payments 서버에 동일 `order_id`로 30s 내 중복 PG 승인 발생 시 자동 취소 안전망 추가 |

## 재발 방지

- [[payments/interface]] API 문서에 `idempotency_key` 재사용 규칙 명시 강화
- PG 웹훅 수신 시 동일 `order_id` 중복 승인 탐지 알람 추가
- 연동 클라이언트 온보딩 체크리스트에 멱등 키 정책 항목 추가

## 관련 문서

- [[idempotency]] — 멱등 키 공통 규약
- [[payments/features/refund]] — 환불 처리 절차
- [[payments/raw/pg-webhook-spec]] — PG 웹훅 이벤트 목록
