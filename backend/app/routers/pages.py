"""위키 페이지 CRUD — 사람이 읽기·작성·편집."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import wiki_store

router = APIRouter(prefix="/api/pages", tags=["pages"])


class PageContent(BaseModel):
    content: str


@router.get("")
def list_pages():
    return {"pages": wiki_store.list_pages()}


@router.get("/{path:path}")
def get_page(path: str):
    try:
        return wiki_store.read_page(path)
    except wiki_store.WikiPathError as e:
        raise HTTPException(400, str(e))
    except FileNotFoundError:
        raise HTTPException(404, "페이지 없음")


@router.put("/{path:path}")
def put_page(path: str, body: PageContent):
    try:
        return wiki_store.write_page(path, body.content)
    except wiki_store.WikiPathError as e:
        raise HTTPException(400, str(e))


@router.delete("/{path:path}")
def delete_page(path: str):
    try:
        return wiki_store.delete_page(path)
    except wiki_store.WikiPathError as e:
        raise HTTPException(400, str(e))
    except FileNotFoundError:
        raise HTTPException(404, "페이지 없음")
