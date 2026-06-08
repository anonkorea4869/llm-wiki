# systemd.service(5) — 발췌 (raw, 불변)

> 원본 man page 발췌. 참고·인용 전용이며 위키처럼 수정하지 않는다.

## [Unit] 섹션 — 의존성과 순서

```
Requires=
    Configures requirement dependencies on other units. If this unit gets
    activated, the units listed here will be activated as well. Note that
    requirement dependencies do not influence the order in which services are
    started or stopped. This ordering must be configured independently with
    After= or Before=.

After=, Before=
    Configures ordering dependencies between units. If unit foo.service
    contains After=bar.service and both units are being started, foo.service's
    start-up is delayed until bar.service has finished starting up.

Wants=
    A weaker version of Requires=. Units listed here will be started if
    possible. Failure to start them does not affect the activation of this unit.
```

## [Service] 섹션 — 실행

```
Type=
    simple   — the ExecStart process is the main process of the service
               (default if ExecStart= is specified).
    notify   — the service sends a notification via sd_notify(3) when it has
               finished starting up; systemd waits for it before proceeding.
    forking  — ExecStart forks a child; the parent exits when start-up is done.

ExecStart=
    Commands with their arguments that are executed when this service is started.

Restart=
    no | on-failure | always | on-abnormal | ...
    Configures whether the service shall be restarted when the service process
    exits. With on-failure, restart only on unclean exit codes/signals.
```
