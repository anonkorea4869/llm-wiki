import pytest

from app import wiki_store
from app.wiki_store import WikiPathError


def test_list_pages_excludes_raw_and_schema():
    paths = {p["path"] for p in wiki_store.list_pages()}
    assert "modules/payments/overview.md" in paths
    assert "_shared/concepts/idempotency.md" in paths
    assert "SCHEMA.md" not in paths
    assert "modules/payments/raw/spec.md" not in paths


def test_read_page_frontmatter_and_links():
    page = wiki_store.read_page("modules/payments/overview.md")
    assert page["frontmatter"]["type"] == "overview"
    assert "idempotency" in page["links"]


def test_extract_links_dedup_and_order():
    assert wiki_store.extract_links("a [[x]] b [[y/z]] [[x]]") == ["x", "y/z"]


def test_search_meta_and_body():
    res = wiki_store.search("결제")
    assert any(r["path"] == "modules/payments/overview.md" for r in res)


def test_catalog_deterministic_and_sorted():
    a = wiki_store.catalog_text()
    assert a == wiki_store.catalog_text()
    paths = [line.split()[1] for line in a.splitlines()]
    assert paths == sorted(paths)


def test_write_and_delete_page():
    rel = "modules/payments/features/refund.md"
    wiki_store.write_page(rel, "---\ntype: feature\ntitle: 환불\naudience: developer\nmodule: payments\nupdated: 2026-06-08\n---\n환불")
    assert any(p["path"] == rel for p in wiki_store.list_pages())
    wiki_store.delete_page(rel)
    assert not any(p["path"] == rel for p in wiki_store.list_pages())


def test_path_traversal_rejected():
    with pytest.raises(WikiPathError):
        wiki_store.read_page("../../etc/passwd")
    with pytest.raises(WikiPathError):
        wiki_store.write_page("../escape.md", "x")


def test_cannot_write_raw_via_pages():
    with pytest.raises(WikiPathError):
        wiki_store.write_page("modules/payments/raw/hack.md", "x")


def test_cannot_write_schema():
    with pytest.raises(WikiPathError):
        wiki_store.write_page("SCHEMA.md", "x")


def test_add_raw_is_create_only():
    wiki_store.add_raw("payments", "new.md", "raw content")
    assert any(r["path"] == "modules/payments/raw/new.md" for r in wiki_store.list_raw())
    with pytest.raises(WikiPathError):
        wiki_store.add_raw("payments", "new.md", "again")
