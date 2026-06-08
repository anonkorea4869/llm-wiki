"""query 파이프라인 — 매뉴얼 tool-use 루프 + 최종 답변 SSE 스트리밍 + 인용 수집."""
import json
import os
import re

from .config import ANTHROPIC_MODEL
from . import llm

# 인용 권위 소스: SCHEMA §5가 규정한 인라인 (출처: 경로) 마커
_CITATION_RE = re.compile(r"\(출처:\s*([^)]+)\)")


def parse_citations(text: str) -> list[str]:
    """(출처: a, `b`, c §3) 마커를 개별 경로로 분리·정규화(백틱 제거, 콤마 분리, 중복 제거)."""
    seen: set[str] = set()
    out: list[str] = []
    for marker in _CITATION_RE.findall(text):
        for part in marker.split(","):
            c = part.strip().strip("`").strip()
            if c and c not in seen:
                seen.add(c)
                out.append(c)
    return out


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def query_stream(question: str):
    """질문 → (델타 토큰 스트림) → citations → done. 키 없으면 error 이벤트."""
    if not os.getenv("ANTHROPIC_API_KEY"):
        yield _sse("error", {"message": "ANTHROPIC_API_KEY 미설정 — backend/.env 에 키를 넣어주세요."})
        return

    client = llm.get_client()
    system = llm.system_blocks()
    messages: list[dict] = [{"role": "user", "content": question}]
    answer_parts: list[str] = []
    read_paths: list[str] = []

    for _ in range(llm.MAX_ITERATIONS):
        async with client.messages.stream(
            model=ANTHROPIC_MODEL,
            max_tokens=4096,
            system=system,
            tools=llm.TOOLS,
            messages=messages,
        ) as stream:
            async for text in stream.text_stream:
                answer_parts.append(text)
                yield _sse("delta", {"text": text})
            final = await stream.get_final_message()

        if final.stop_reason != "tool_use":
            break

        messages.append({"role": "assistant", "content": final.content})
        results = []
        for block in final.content:
            if block.type == "tool_use":
                if block.name == "read_page" and isinstance(block.input, dict):
                    read_paths.append(block.input.get("path", ""))
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": llm.run_tool(block.name, block.input),
                })
        messages.append({"role": "user", "content": results})

    full = "".join(answer_parts)
    yield _sse("citations", {
        "citations": parse_citations(full),          # 권위: 인라인 (출처:) 마커
        "read_paths": [p for p in dict.fromkeys(read_paths) if p],  # 교차확인: 실제 읽은 경로
    })
    yield _sse("done", {})
