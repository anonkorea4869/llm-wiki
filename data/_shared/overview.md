---
type: overview
audience: newcomer
title: 서비스 관리(init 시스템) 전체 지도
owners: [platform-team]
status: stable
tags: [init, service, supervision, systemd, openrc]
updated: 2026-06-08
---

# 서비스 관리(init 시스템) 전체 지도

리눅스에서 부팅을 마친 뒤 PID 1로 떠서 **서비스(데몬)를 시작·감시·종료**하는 계층을 init 시스템이라 한다.
같은 목표(서비스 수퍼비전)를 서로 다른 설계로 구현한 여러 모듈이 공존한다.

## 모듈 지도

| 모듈 | 성격 | 특징 |
|---|---|---|
| [[systemd]] | 선언적·통합형 | unit 파일, 의존성 그래프, 소켓 활성화, cgroup 통합. 주류 배포판 기본 |
| [[openrc]] | 스크립트·경량형 | 의존성 기반 셸 스크립트. 보통 sysvinit/busybox-init 위에서 동작 |

두 모듈 모두 [[service-supervision]] 공통 개념(상태 모델·의존성·재시작 정책)을 구현한다.
모듈 간 계약과 차이는 각 모듈 interface 문서에서 비교한다([[systemd/interface]], [[openrc/interface]]).

## 어디서부터 볼까

- **신입**: 각 모듈 overview → [[service-supervision]]
- **개발자**: [[systemd/interface]] · [[openrc/interface]] (서비스 선언 방식 비교)
- **엔지니어**: [[systemd/guide]] · [[openrc/guide]] (운영·트러블슈팅)
