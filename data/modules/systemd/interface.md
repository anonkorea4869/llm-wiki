---
type: interface
module: systemd
audience: developer
title: systemd 인터페이스 — 서비스 선언·의존성
owners: [kim-jisoo]
status: stable
tags: [systemd, unit, dependency, api]
updated: 2026-06-08
---

# systemd 인터페이스 — 서비스 선언·의존성

## unit 파일 계약

`.service` unit의 최소 형태 (출처: modules/systemd/raw/systemd-service-man.md §[Service]):

```ini
[Unit]
Description=My API
After=network-online.target
Requires=postgresql.service

[Service]
Type=notify
ExecStart=/usr/bin/myapi
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## 의존성 선언 (핵심 계약)

| 지시어 | 의미 | 축 |
|---|---|---|
| `Requires=` | 해당 unit이 함께 시작/정지돼야 함 | 요구 |
| `Wants=` | 가능하면 함께 시작(실패 무시) | 요구(약) |
| `After=` / `Before=` | 시작 순서 | 순서 |

> 주의: `Requires=`만 주고 `After=`를 빠뜨리면 **요구는 하되 순서가 없어** 경쟁 상태가 난다
> (출처: modules/systemd/raw/systemd-service-man.md §[Unit]). [[service-supervision]]의 "요구 vs 순서" 두 축 참조.
> 실제 장애는 [[systemd/cases/ordering-deadlock]].

## 다른 모듈과의 관계

- [[openrc]]: 같은 목표를 셸 스크립트 `depend()`로 표현하며 `need`가 요구+순서를 함께 함의 — 매핑표는 [[openrc/interface]].
- 소켓 기반 지연 시작은 [[systemd/features/socket-activation]]로 분리.

## 상태 조회 인터페이스

`systemctl is-active <unit>`, `systemctl list-dependencies <unit>`, `systemctl show -p After,Requires <unit>`.
