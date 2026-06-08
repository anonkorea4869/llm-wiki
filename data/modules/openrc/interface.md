---
type: interface
module: openrc
audience: developer
title: OpenRC 인터페이스 — depend()와 systemd 매핑
owners: [lee-soo]
status: stable
tags: [openrc, dependency, init-script]
updated: 2026-06-08
---

# OpenRC 인터페이스 — `depend()`와 systemd 매핑

## init 스크립트 계약

```sh
#!/sbin/openrc-run
command=/usr/bin/myapi
command_background=true
pidfile=/run/myapi.pid

depend() {
    need postgresql        # 요구+순서: 없으면 시작 안 하고, 먼저 시작시킴
    after net              # 순서: net 이후 시작
}
```

## 의존성 선언

| openrc | 의미 | 축 | systemd 대응 |
|---|---|---|---|
| `need` | 필요(없으면 실패), 먼저 시작 | 요구+순서 | `Requires=` + `After=` |
| `use` | 있으면 사용(실패 무시) | 요구(약)+순서 | `Wants=` + `After=` |
| `after` / `before` | 시작 순서 | 순서 | `After=` / `Before=` |

핵심 차이: openrc의 `need`는 **요구와 순서를 함께** 함의하지만, [[systemd]]는 `Requires=`(요구)와 `After=`(순서)를 **분리**한다.
그래서 systemd → openrc(또는 반대)로 옮길 때 이 매핑을 놓치면 순서 버그가 난다 —
[[service-supervision]]의 요구 vs 순서, systemd 쪽 장애 사례는 [[systemd/cases/ordering-deadlock]] 참조.

## 상태 조회 인터페이스

`rc-status`, `rc-service <name> status`, `rc-update show`.
