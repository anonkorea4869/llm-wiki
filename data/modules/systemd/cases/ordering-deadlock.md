---
type: case
module: systemd
audience: engineer
title: 사례 — Requires만 주고 After 누락으로 인한 시작 경쟁
owners: [park-minho]
status: stable
tags: [systemd, incident, dependency, ordering]
updated: 2026-06-08
---

# 사례 — `Requires=`만 주고 `After=` 누락으로 인한 시작 경쟁

## 증상

고객사 서버에서 `myapi.service`가 부팅 직후 **간헐적으로** `failed`. 수동 `systemctl start`는 항상 성공.
로그: `could not connect to database: Connection refused`.

## 원인

unit에 `Requires=postgresql.service`만 있고 `After=postgresql.service`가 없었다.
`Requires=`는 **함께 시작**을 보장할 뿐 **순서**는 보장하지 않는다
(출처: modules/systemd/raw/systemd-service-man.md §[Unit]). 그래서 DB가 listen 하기 전에 API가 먼저 떠 connect 실패.
수동 시작은 이미 DB가 떠 있어 재현되지 않았다. 개념 배경은 [[service-supervision]]의 "요구 vs 순서" 참조.

## 조치

`[Unit]`에 순서 의존을 추가:

```ini
Requires=postgresql.service
After=postgresql.service
```

DB의 실제 준비(listen)까지 보장하려면 헬스체크 래퍼나 `Type=notify` 기반의 준비 신호를 사용한다.

## 재발 방지

- 리뷰 체크: `Requires=`/`Wants=`에는 대응하는 `After=`가 있는지 확인
- `systemd-analyze verify`를 CI에 추가
- 선언 계약은 [[systemd/interface]], openrc로의 마이그레이션 차이는 [[openrc/interface]] 참조
