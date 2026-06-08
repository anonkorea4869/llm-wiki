---
type: feature
module: systemd
audience: developer
title: 소켓 활성화 (Socket Activation)
owners: [kim-jisoo]
status: stable
tags: [systemd, socket, lazy-start]
aliases: [소켓활성화, socket-activation]
updated: 2026-06-08
---

# 소켓 활성화 (Socket Activation)

## 개요

systemd가 소켓을 먼저 열어두고, **첫 연결이 올 때 서비스를 시작**하는 지연 시작 기법.
부팅 시 모든 데몬을 동시에 띄우지 않아 시작 시간과 의존성 결합을 줄인다.

## 구성

`foo.socket` + `foo.service` 쌍으로 동작한다:

```ini
# foo.socket
[Socket]
ListenStream=8080

[Install]
WantedBy=sockets.target
```

연결이 오면 systemd가 `foo.service`를 시작하고 수락된 파일 디스크립터를 전달한다(서비스는 `sd_listen_fds()`로 수신).

## 의존성과의 관계

소켓이 먼저 떠 있으므로 클라이언트는 서비스 시작 완료 전에 connect 가능 →
"A가 B를 `After=`로 기다릴" 필요가 줄어든다. 기본 의존성 규칙은 [[systemd/interface]], 공통 개념은 [[service-supervision]] 참조.

## 제약

- 연결 직후 서버가 배너를 먼저 보내는 프로토콜(SMTP 등)은 지연이 사용자에게 노출될 수 있음.
- [[openrc]]에는 동등 기능이 기본 제공되지 않아 별도 수퍼바이저가 필요하다.
