"""디스크 위 마크다운 위키 저장소 — CRUD, frontmatter, [[link]], 카탈로그, 검색.

불변 원칙: 위키 본문은 디스크 마크다운(DB 아님), raw/ 는 불변(페이지 CRUD로 수정 불가),
SCHEMA.md/index.md 는 직접 편집 대상이 아니다.
"""
from __future__ import annotations

import re
from pathlib import Path

import frontmatter

from .config import WIKI_DATA_DIR

_LINK_RE = re.compile(r"\[\[([^\]\n]+)\]\]")
# 카탈로그/CRUD에서 제외할 루트 파일 (사람이 직접 편집하지 않음)
_EXCLUDED_ROOT_FILES = {"SCHEMA.md", "index.md"}


class WikiPathError(ValueError):
    """데이터 디렉토리를 벗어나거나 허용되지 않는 경로."""


def _resolve(rel: str) -> Path:
    """rel(데이터 루트 기준 상대경로)을 절대경로로 변환. data 디렉토리 밖이면 거부(경로 traversal 방지)."""
    rel = rel.strip().lstrip("/")
    p = (WIKI_DATA_DIR / rel).resolve()
    if p != WIKI_DATA_DIR and WIKI_DATA_DIR not in p.parents:
        raise WikiPathError(f"경로가 데이터 디렉토리를 벗어남: {rel}")
    return p


def _rel(p: Path) -> str:
    return p.relative_to(WIKI_DATA_DIR).as_posix()


def _is_raw(rel: str) -> bool:
    return "raw" in Path(rel).parts


def _is_hidden(rel: str) -> bool:
    return any(part.startswith(".") for part in Path(rel).parts)


def _is_page_file(p: Path) -> bool:
    if p.suffix != ".md":
        return False
    rel = _rel(p)
    if _is_raw(rel):
        return False
    if "/" not in rel and rel in _EXCLUDED_ROOT_FILES:
        return False
    return True


def extract_links(text: str) -> list[str]:
    """본문에서 [[위키링크]] 추출 (순서 유지, 중복 제거)."""
    seen: set[str] = set()
    out: list[str] = []
    for m in _LINK_RE.findall(text):
        link = m.strip()
        if link and link not in seen:
            seen.add(link)
            out.append(link)
    return out


def _entry(p: Path) -> dict:
    post = frontmatter.load(str(p))
    meta = post.metadata
    return {
        "path": _rel(p),
        "type": meta.get("type"),
        "title": meta.get("title") or _rel(p),
        "module": meta.get("module"),
        "audience": meta.get("audience"),
        "status": meta.get("status"),
        "tags": meta.get("tags") or [],
        "updated": str(meta.get("updated")) if meta.get("updated") is not None else None,
    }


def list_pages() -> list[dict]:
    """모든 위키 페이지의 카탈로그 항목(frontmatter 요약), path 정렬."""
    pages = [_entry(p) for p in WIKI_DATA_DIR.rglob("*.md") if _is_page_file(p)]
    pages.sort(key=lambda e: e["path"])
    return pages


def read_page(rel: str) -> dict:
    p = _resolve(rel)
    if not p.is_file():
        raise FileNotFoundError(rel)
    text = p.read_text(encoding="utf-8")
    post = frontmatter.loads(text)
    return {
        "path": _rel(p),
        "frontmatter": post.metadata,
        "body": post.content,
        "links": extract_links(post.content),
        "source": text,  # frontmatter 포함 원본 — 에디터 편집용
    }


def write_page(rel: str, content: str) -> dict:
    p = _resolve(rel)
    if p.suffix != ".md":
        raise WikiPathError("위키 페이지는 .md 여야 함")
    rp = _rel(p)
    if _is_raw(rp):
        raise WikiPathError("raw 경로는 페이지로 쓸 수 없음 (raw는 불변)")
    if rp in _EXCLUDED_ROOT_FILES:
        raise WikiPathError(f"{rp} 는 직접 수정할 수 없음")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    return {"path": rp}


def delete_page(rel: str) -> dict:
    p = _resolve(rel)
    rp = _rel(p)
    if _is_raw(rp) or rp in _EXCLUDED_ROOT_FILES:
        raise WikiPathError("삭제할 수 없는 경로")
    if not p.is_file():
        raise FileNotFoundError(rel)
    p.unlink()
    return {"path": rp, "deleted": True}


def list_dirs() -> list[str]:
    """위키 페이지 영역의 모든 디렉토리(상대경로, 정렬). raw·숨김 디렉토리는 제외 — 빈 폴더 표시용."""
    out = [
        _rel(p)
        for p in WIKI_DATA_DIR.rglob("*")
        if p.is_dir() and not _is_raw(_rel(p)) and not _is_hidden(_rel(p))
    ]
    out.sort()
    return out


def make_dir(rel: str) -> dict:
    """위키 디렉토리 생성 (이미 있으면 그대로 OK). raw·숨김·루트 경로는 거부."""
    p = _resolve(rel)
    rp = _rel(p)
    if rp in ("", "."):
        raise WikiPathError("디렉토리 경로가 비어 있음")
    if _is_raw(rp):
        raise WikiPathError("raw 디렉토리는 만들 수 없음 (raw는 불변)")
    if _is_hidden(rp):
        raise WikiPathError("숨김 디렉토리는 만들 수 없음")
    if p.exists() and not p.is_dir():
        raise WikiPathError("같은 경로에 파일이 있음")
    p.mkdir(parents=True, exist_ok=True)
    return {"path": rp}


def catalog_text() -> str:
    """LLM 시스템 프롬프트에 주입할 결정적(정렬) 카탈로그 — prompt caching 무효화 방지."""
    lines = []
    for e in list_pages():  # 이미 path 정렬
        tags = ", ".join(e["tags"]) if e["tags"] else ""
        meta = f"{e['type']}/{e['audience']}" if e["type"] else ""
        suffix = f" (tags: {tags})" if tags else ""
        lines.append(f"- {e['path']} [{meta}] {e['title']}{suffix}")
    return "\n".join(lines)


def search(query: str, limit: int = 20) -> list[dict]:
    q = query.strip().lower()
    if not q:
        return []
    results = []
    for p in WIKI_DATA_DIR.rglob("*.md"):
        if not _is_page_file(p):
            continue
        post = frontmatter.load(str(p))
        meta = post.metadata
        rel = _rel(p)
        hay_meta = " ".join(
            str(x) for x in [
                rel, meta.get("title"), meta.get("module"), meta.get("type"),
                meta.get("audience"), " ".join(meta.get("tags") or []),
                " ".join(meta.get("aliases") or []),
            ]
        ).lower()
        in_meta = q in hay_meta
        in_body = q in post.content.lower()
        if not (in_meta or in_body):
            continue
        results.append({
            "path": rel,
            "title": meta.get("title") or rel,
            "type": meta.get("type"),
            "module": meta.get("module"),
            "matched_in": "title/meta" if in_meta else "body",
            "score": (2 if in_meta else 0) + (1 if in_body else 0),
        })
    results.sort(key=lambda r: (-r["score"], r["path"]))
    return results[:limit]


# ---- raw (불변 원본 참고자료) ----

def list_raw() -> list[dict]:
    out = []
    for p in WIKI_DATA_DIR.rglob("*"):
        if p.is_file() and _is_raw(_rel(p)):
            out.append({"path": _rel(p), "size": p.stat().st_size})
    out.sort(key=lambda e: e["path"])
    return out


def add_raw(module: str, filename: str, content: str) -> dict:
    """모듈 raw 디렉토리에 원본 참고자료 추가 (create-only — 이미 있으면 거부, raw 불변)."""
    if "/" in module or module in ("", ".", ".."):
        raise WikiPathError("잘못된 모듈명")
    if "/" in filename or filename in ("", ".", ".."):
        raise WikiPathError("잘못된 파일명")
    p = _resolve(f"modules/{module}/raw/{filename}")
    if not _is_raw(_rel(p)):
        raise WikiPathError("raw 경로가 아님")
    if p.exists():
        raise WikiPathError("raw 파일이 이미 존재함 (raw는 불변)")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    return {"path": _rel(p)}
