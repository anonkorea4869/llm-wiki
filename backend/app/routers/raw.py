"""raw 참고자료 — 목록 / 추가(create-only, 불변)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import wiki_store

router = APIRouter(prefix="/api/raw", tags=["raw"])


class RawUpload(BaseModel):
    module: str
    filename: str
    content: str


@router.get("")
def list_raw():
    return {"raw": wiki_store.list_raw()}


@router.post("")
def add_raw(body: RawUpload):
    try:
        return wiki_store.add_raw(body.module, body.filename, body.content)
    except wiki_store.WikiPathError as e:
        raise HTTPException(400, str(e))
