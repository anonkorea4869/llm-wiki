# LLM-Wiki Backend

FastAPI 기반 백엔드 스켈레톤. 현재 Phase 0 — 부팅 및 헬스체크만 제공한다.

## 실행 방법

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp ../.env.example ../.env   # 루트 .env 에 ANTHROPIC_API_KEY 입력

uvicorn app.main:app --reload --port 8000 --env-file ../.env
```

헬스체크 확인:

```bash
curl http://localhost:8000/api/health
# {"status":"ok"}
```
