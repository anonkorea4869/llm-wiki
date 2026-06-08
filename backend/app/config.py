"""백엔드 설정 — 데이터 디렉토리와 LLM 모델."""
import os
from pathlib import Path

# 기본값: 프로젝트 루트의 data/ (backend/app/config.py 기준 2단계 상위)
_DEFAULT_DATA_DIR = Path(__file__).resolve().parents[2] / "data"

WIKI_DATA_DIR = Path(os.getenv("WIKI_DATA_DIR", _DEFAULT_DATA_DIR)).resolve()

# 플랜 §4.3 확정: v1은 단일 모델
ANTHROPIC_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-6")
