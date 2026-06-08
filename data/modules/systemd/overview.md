---
type: overview
module: systemd
audience: newcomer
title: systemd 개요
owners: [kim-jisoo]
status: stable
tags: [systemd, init, unit, cgroup]
aliases: [시스템디, systemd]
updated: 2026-06-08
---

# systemd 개요

## 목적

systemd는 리눅스의 init 시스템이자 서비스 관리자다. PID 1로 부팅을 마치고,
**unit**이라는 선언적 정의로 서비스·소켓·타이머·마운트 등을 의존성 그래프에 따라 관리한다.
[[service-supervision]] 모델을 선언적으로 구현한 모듈이다.

## 핵심 개념

| 개념 | 설명 |
|---|---|
| unit | 관리 대상의 선언 단위(`.service`, `.socket`, `.timer` 등) |
| target | 여러 unit을 묶는 동기화 지점(예: `multi-user.target`) |
| 의존성 | `Requires=`(요구) / `After=`(순서)로 분리 표현 (출처: modules/systemd/raw/systemd-service-man.md §[Unit]) |
| 소켓 활성화 | 첫 연결 시 서비스를 지연 시작 — [[systemd/features/socket-activation]] |
| cgroup 통합 | 서비스별 프로세스를 cgroup으로 묶어 자원 제어·추적 |

## 빠른 시작

1. unit 작성: `/etc/systemd/system/<name>.service`
2. 반영: `systemctl daemon-reload`
3. 시작·부팅등록: `systemctl enable --now <name>`
4. 상태·로그: `systemctl status <name>`, `journalctl -u <name>`

설정·운영은 [[systemd/guide]], [[openrc]]와의 차이는 [[systemd/interface]] 참조.
