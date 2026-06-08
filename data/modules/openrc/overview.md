---
type: overview
module: openrc
audience: newcomer
title: OpenRC 개요
owners: [lee-soo]
status: stable
tags: [openrc, init, service, dependency]
aliases: [오픈알씨, openrc]
updated: 2026-06-08
---

# OpenRC 개요

## 목적

OpenRC는 의존성 기반의 **경량 서비스 관리자**다. PID 1을 직접 차지하지 않고
보통 sysvinit/busybox-init 위에서 동작하며, 서비스는 **셸 스크립트**(`/etc/init.d/<name>`)로 기술한다.
[[service-supervision]] 모델을 스크립트 방식으로 구현한 모듈로, [[systemd]]와 같은 목표를 다른 방식으로 달성한다.

## 핵심 개념

| 개념 | 설명 |
|---|---|
| init 스크립트 | `/etc/init.d/<name>` — `start`/`stop`/`depend` 정의 |
| `depend()` | 서비스 의존성 선언(need/use/after/before) |
| runlevel | 서비스 묶음(예: `default`, `boot`) |
| `rc-service` / `rc-update` | 서비스 제어 / runlevel 등록 |

## 빠른 시작

1. 스크립트 작성: `/etc/init.d/myapi` (실행 권한 부여)
2. 등록: `rc-update add myapi default`
3. 시작: `rc-service myapi start`
4. 상태: `rc-status`

systemd와의 선언 방식 차이는 [[openrc/interface]], 운영은 [[openrc/guide]] 참조.
