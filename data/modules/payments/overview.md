---
type: overview
module: payments
audience: newcomer
title: 결제 모듈 개요
owners: [kim-jisoo, park-minho]
status: stable
tags: [payment, pg, checkout]
aliases: [결제, 페이먼츠, payments]
updated: 2026-06-08
---

# 결제 모듈 개요

## 목적

payments 모듈은 고객의 구매 대금을 PG(Payment Gateway)를 통해 수납하고, 결제 결과를 주문·정산 시스템에 전달하는 역할을 한다. 서비스 내 모든 유료 거래의 진입점이다.

## 핵심 개념

| 개념 | 설명 |
|---|---|
| 결제 요청 | 고객이 상품/서비스 구매를 위해 금액·수단을 선택하는 행위 |
| PG 연동 | 외부 PG사(토스페이먼츠, KG이니시스 등)에 카드·계좌 처리를 위임 |
| 웹훅 수신 | PG가 결제 완료·실패·취소 결과를 서버로 비동기 통보 (출처: modules/payments/raw/pg-webhook-spec.md) |
| 멱등 처리 | 동일 요청이 중복 수신돼도 단 한 번만 처리 — [[idempotency]] 참조 |
| 정산 | 수납 금액을 [[ledger]] 모듈로 전달해 원장에 기록 |

## 모듈 경계

payments는 **결제 수납·취소·환불**만 담당한다. 주문 생성은 `orders` 모듈, 사용자 인증은 [[auth]] 모듈, 알림(영수증 발송)은 [[notification]] 모듈이 처리한다.

## 빠른 시작

1. 환경변수 설정 → [[payments/guide]] 참조
2. PG 웹훅 엔드포인트 등록 (PG 콘솔에서 `POST /webhooks/pg` 로 설정)
3. 테스트 카드로 결제 시도: PG 샌드박스 키를 `PG_SECRET_KEY`에 주입 후 `/v1/payments` 호출
4. 환불이 필요하면 [[payments/features/refund]] 참조
