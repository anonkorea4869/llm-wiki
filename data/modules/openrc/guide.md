---
type: guide
module: openrc
audience: engineer
title: OpenRC 운영 가이드
owners: [lee-soo]
status: stable
tags: [openrc, ops, troubleshooting]
updated: 2026-06-08
---

# OpenRC 운영 가이드

## 배포 체크리스트

1. 스크립트 실행 권한: `chmod +x /etc/init.d/<name>`
2. 의존성·설명 확인: `rc-service <name> describe`, `rc-update show`
3. runlevel 등록: `rc-update add <name> default`

## 트러블슈팅

### 서비스가 시작되지 않음
- `rc-service <name> start` 출력과 `/var/log/rc.log` 확인
- `command_background=true`인데 `pidfile` 미지정이면 감시 실패 → pidfile 명시

### 의존 서비스가 먼저 안 뜸
- `depend()`의 `need`/`after`가 맞는지 확인. openrc의 `need`는 순서까지 보장하므로
  systemd에서 옮겨올 때 `Requires=`만 보고 `after`를 빠뜨리지 않도록 주의([[openrc/interface]] 매핑표).

### 부팅 시 교착·순환
- `rc-update -v show`로 runlevel별 의존 확인. 순환이면 `after`/`before` 재정렬.

## systemd와 혼용

한 호스트에서 둘을 동시에 PID 1로 쓸 수 없다. 컨테이너 등에서 openrc를 보조로 쓸 때는
[[service-supervision]] 모델 차이를 먼저 이해할 것.
