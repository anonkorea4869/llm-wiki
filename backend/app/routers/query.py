"""LLM 질의응답 — 인용 포함 답변(SSE 스트리밍)."""
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .. import pipelines

router = APIRouter(prefix="/api/query", tags=["query"])


class Query(BaseModel):
    question: str


@router.post("")
async def query(body: Query):
    return StreamingResponse(
        pipelines.query_stream(body.question),
        media_type="text/event-stream",
    )
