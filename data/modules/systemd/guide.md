---
type: guide
module: systemd
audience: engineer
title: systemd 운영 가이드
owners: [park-minho]
status: stable
tags: [systemd, ops, troubleshooting, journal]
updated: 2026-06-08
---

# systemd 운영 가이드

## 배포 체크리스트

1. unit 문법 검증: `systemd-analyze verify <name>.service`
2. `systemctl daemon-reload` 후 `systemctl enable --now <name>`
3. 부팅 영향 확인: `systemd-analyze critical-chain <name>.service`

## 트러블슈팅

### 서비스가 시작되지 않음
- `systemctl status <name>` / `journalctl -u <name> -b` 로 종료 코드·로그 확인
- `Type=notify`인데 `sd_notify` 미호출이면 활성화가 멈춤 → `Type=simple`로 점검 (출처: modules/systemd/raw/systemd-service-man.md §Type)

### 의존성·순서 문제로 멈춤(부팅 지연·교착)
- `systemd-analyze blame`, `systemd-analyze critical-chain`으로 지연 지점 확인
- `Requires=`만 있고 `After=`가 없으면 순서 미보장 → [[systemd/cases/ordering-deadlock]] 참조
- 순환 의존이면 systemd가 한쪽 `After=`를 끊고 경고 → `journalctl -b | grep -i cycle`

### 재시작 폭주
- `Restart=on-failure`에 `StartLimitIntervalSec` / `StartLimitBurst`로 백오프·상한 설정

## 모니터링

- 실패 unit: `systemctl --failed`
- 자원: `systemd-cgtop` (cgroup별 CPU/메모리)
