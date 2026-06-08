"""Anthropic SDK 래퍼 — SCHEMA+카탈로그 시스템 프롬프트(prompt caching) + 읽기 전용 tool-use.

v1: LLM은 위키/raw를 읽기 전용으로 조회해 인용 포함 답변만 한다(수정 없음).
"""
from functools import lru_cache

from anthropic import AsyncAnthropic

from .config import WIKI_DATA_DIR
from . import wiki_store

MAX_ITERATIONS = 8  # tool 루프 폭주 방지

# 읽기 전용 도구 — 위키/raw 조회만
TOOLS = [
    {
        "name": "list_pages",
        "description": "전체 위키 페이지 카탈로그(경로·타입·대상·제목)를 반환한다.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "read_page",
        "description": "경로의 위키 페이지 또는 raw 원본 본문을 읽는다. 경로는 data/ 루트 기준 (예: modules/payments/guide.md).",
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string", "description": "data/ 루트 기준 경로"}},
            "required": ["path"],
        },
    },
    {
        "name": "search",
        "description": "키워드로 위키 페이지를 검색해 관련 경로 목록을 반환한다.",
        "input_schema": {
            "type": "object",
            "properties": {"q": {"type": "string"}},
            "required": ["q"],
        },
    },
]

_INSTRUCTIONS = (
    "당신은 사내 소프트웨어 위키의 질의응답 어시스턴트다. 아래 SCHEMA(작성·답변 규약)와 카탈로그를 따른다.\n"
    "v1에서는 위키를 수정하지 않고 읽기 전용으로만 조회해 답한다. 질문의 의도·페르소나를 파악하고, "
    "search/read_page 도구로 관련 페이지·raw를 끌어와 근거를 확인한 뒤, **모든 사실 주장에 "
    "`(출처: data/ 루트 기준 전체경로)`** 를 표기해 답하라(예: (출처: modules/payments/guide.md)). "
    "위키·raw에 근거가 없으면 추측하지 말고 모른다고 답하고 어떤 페이지가 비어있는지 알려라."
)


@lru_cache(maxsize=1)
def get_client() -> AsyncAnthropic:
    return AsyncAnthropic()  # ANTHROPIC_API_KEY 환경변수 사용


def _schema_text() -> str:
    p = WIKI_DATA_DIR / "SCHEMA.md"
    return p.read_text(encoding="utf-8") if p.exists() else ""


def system_blocks() -> list[dict]:
    """SCHEMA + 결정적 카탈로그를 단일 system 블록으로 (prompt caching)."""
    text = (
        f"{_INSTRUCTIONS}\n\n"
        f"== SCHEMA.md ==\n{_schema_text()}\n\n"
        f"== 카탈로그 (path [type/audience] title) ==\n{wiki_store.catalog_text()}\n"
    )
    return [{"type": "text", "text": text, "cache_control": {"type": "ephemeral"}}]


def run_tool(name: str, inp: dict) -> str:
    """읽기 전용 도구 실행 — 실패는 문자열 오류로 반환(루프가 회복하도록)."""
    try:
        if name == "list_pages":
            return wiki_store.catalog_text() or "(빈 위키)"
        if name == "read_page":
            page = wiki_store.read_page(inp["path"])
            return f"# {page['path']}\n\n{page['body']}"
        if name == "search":
            res = wiki_store.search(inp["q"])
            return "\n".join(f"{r['path']} — {r['title']}" for r in res) or "결과 없음"
    except (wiki_store.WikiPathError, FileNotFoundError) as e:
        return f"오류: {e}"
    return f"알 수 없는 도구: {name}"
