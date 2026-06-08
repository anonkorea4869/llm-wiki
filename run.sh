#!/usr/bin/env bash
# 프로젝트 실행 스크립트.
# - 시작 전 대상 포트를 점유한 프로세스가 있으면 종료한다.
# - 백엔드(FastAPI/uvicorn)와 프론트(Vite)를 함께 띄운다.
# - Ctrl+C(또는 종료) 시 두 서버를 정리한다.
# 포트는 환경변수로 덮어쓸 수 있다: FRONTEND_PORT=3100 BACKEND_PORT=3101 ./run.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_PORT="${FRONTEND_PORT:-3100}"
BACKEND_PORT="${BACKEND_PORT:-3101}"

# 해당 포트를 LISTEN 중인 프로세스를 종료한다.
free_port() {
  local port="$1" pids
  pids="$(lsof -ti "tcp:${port}" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    echo "  포트 ${port} 사용 중 (PID ${pids//$'\n'/ }) → 종료"
    kill $pids 2>/dev/null || true
    sleep 1
    pids="$(lsof -ti "tcp:${port}" -sTCP:LISTEN 2>/dev/null || true)"
    if [ -n "$pids" ]; then
      echo "  ${port} 강제 종료"
      kill -9 $pids 2>/dev/null || true
    fi
  fi
  return 0
}

cleanup() {
  echo
  echo "▶ 종료 중…"
  free_port "$FRONTEND_PORT"
  free_port "$BACKEND_PORT"
}
trap cleanup INT TERM EXIT

echo "▶ 포트 정리 (${BACKEND_PORT}, ${FRONTEND_PORT})"
free_port "$BACKEND_PORT"
free_port "$FRONTEND_PORT"

# 의존성 부트스트랩(없을 때만)
if [ ! -x "$ROOT/backend/.venv/bin/python" ]; then
  echo "▶ 백엔드 venv 생성·설치"
  python3 -m venv "$ROOT/backend/.venv"
  "$ROOT/backend/.venv/bin/pip" install -q -r "$ROOT/backend/requirements.txt"
fi
if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "▶ 프론트 의존성 설치"
  npm install --prefix "$ROOT/frontend"
fi

echo "▶ 백엔드 :${BACKEND_PORT}"
if [ -f "$ROOT/.env" ]; then
  "$ROOT/backend/.venv/bin/python" -m uvicorn app.main:app \
    --app-dir "$ROOT/backend" --env-file "$ROOT/.env" --port "$BACKEND_PORT" --reload &
else
  echo "  ⚠ $ROOT/.env 없음 — 질의 채팅엔 ANTHROPIC_API_KEY 필요"
  "$ROOT/backend/.venv/bin/python" -m uvicorn app.main:app \
    --app-dir "$ROOT/backend" --port "$BACKEND_PORT" --reload &
fi

echo "▶ 프론트 :${FRONTEND_PORT}"
npm run dev --prefix "$ROOT/frontend" -- --port "$FRONTEND_PORT" --strictPort &

echo
echo "✅ http://localhost:${FRONTEND_PORT}  (백엔드 :${BACKEND_PORT})  — 중지: Ctrl+C"
wait
