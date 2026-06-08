"""카탈로그/본문 검색."""
from fastapi import APIRouter

from .. import wiki_store

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
def search(q: str = ""):
    return {"query": q, "results": wiki_store.search(q)}
