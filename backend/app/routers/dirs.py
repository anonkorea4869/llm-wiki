"""위키 디렉토리 — 목록 / 생성 (빈 폴더 포함, 트리 표시용)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import wiki_store

router = APIRouter(prefix="/api/dirs", tags=["dirs"])


class DirCreate(BaseModel):
    path: str


@router.get("")
def list_dirs():
    return {"dirs": wiki_store.list_dirs()}


@router.post("")
def create_dir(body: DirCreate):
    try:
        return wiki_store.make_dir(body.path)
    except wiki_store.WikiPathError as e:
        raise HTTPException(400, str(e))
