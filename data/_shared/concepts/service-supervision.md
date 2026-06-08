---
type: concept
audience: developer
title: 서비스 수퍼비전 (Service Supervision)
owners: [platform-team]
status: stable
tags: [supervision, init, dependency, restart]
aliases: [수퍼비전, 서비스감시, supervision]
updated: 2026-06-08
---

# 서비스 수퍼비전 (Service Supervision)

init 시스템이 서비스를 **시작·감시·재시작**하는 공통 모델. [[systemd]]와 [[openrc]]는 용어는 달라도 아래 개념을 공유한다.

## 핵심 요소

| 개념 | 설명 |
|---|---|
| 서비스 정의 | 무엇을 어떻게 실행할지의 선언(실행 명령·사용자·환경) |
| 의존성 | "A는 B 이후/필요" 관계. 시작 순서와 실패 전파를 결정 |
| 상태 모델 | inactive → activating → active → failed 등 생애주기 |
| 재시작 정책 | 비정상 종료 시 재시작 여부·횟수·백오프 |
| 감시(supervision) | 데몬이 죽으면 감지해 정책에 따라 조치 |

## 의존성의 두 축 (중요)

- **요구(requirement)**: B가 없으면 A를 시작하지 않음 — 강한 결합
- **순서(ordering)**: B를 A보다 먼저 시작 — 순서만 보장, 실패 전파는 별개

이 둘을 **분리하느냐 합치느냐**가 모듈을 가른다.
[[systemd]]는 둘을 분리(`Requires=` vs `After=`)하고, [[openrc]]는 `need`가 둘을 함께 함의한다.
혼동하면 "필요는 했는데 순서를 안 줘서" 경쟁 상태가 생긴다 — 대표 사례는 [[systemd/cases/ordering-deadlock]].
