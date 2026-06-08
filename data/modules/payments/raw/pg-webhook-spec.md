# PG 웹훅 스펙 발췌 (토스페이먼츠 v2, 2026-03)

> 이 파일은 불변 원본 참고자료다. 내용을 수정하지 말고 인용만 할 것.

---

## §1. 웹훅 개요

PG는 결제 상태 변경 시 등록된 URL로 HTTP POST 요청을 전송한다.
요청 헤더에 `X-Toss-Signature` 를 포함하며, 수신 서버는 반드시 서명을 검증해야 한다.

## §2. 공통 페이로드

```json
{
  "eventType": "PAYMENT_STATUS_CHANGED",
  "createdAt": "2026-04-11T14:23:01+09:00",
  "data": {
    "paymentKey": "pay_abc123",
    "orderId": "ord_xyz",
    "status": "DONE",
    "totalAmount": 15000,
    "currency": "KRW"
  }
}
```

`status` 값: `DONE` (승인 완료) · `FAILED` · `CANCELED` · `PARTIAL_CANCELED`

## §3. 서명 검증

```
HMAC-SHA256(secret, rawBody)
```

`X-Toss-Signature` 헤더값과 비교. 불일치 시 `400` 반환 권고.

## §4. 재전송 정책

PG는 응답이 `200`이 아닌 경우 최대 5회(1분 간격) 재전송한다.
수신 서버는 웹훅 핸들러를 멱등하게 구현해야 한다.

## §5. 취소·환불 API

### §5.1 전액 취소

```
POST https://api.tosspayments.com/v1/payments/{paymentKey}/cancel
Authorization: Basic base64(secret:)

{ "cancelReason": "고객 요청" }
```

### §5.2 부분 취소

`cancelAmount` 필드 추가. **체크카드 및 일부 법인카드는 부분 취소 불가** — 전액 취소 후 재결제 안내 필요.

```json
{ "cancelReason": "부분 취소", "cancelAmount": 5000 }
```
