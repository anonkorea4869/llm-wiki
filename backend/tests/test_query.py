from fastapi.testclient import TestClient

from app.main import app
from app import llm, pipelines

client = TestClient(app)


def test_query_without_key_yields_error_event(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    r = client.post("/api/query", json={"question": "환불은 어떻게 하나요?"})
    assert r.status_code == 200
    assert "event: error" in r.text


def test_parse_citations_splits_strips_dedup():
    txt = ("A (출처: `modules/systemd/guide.md`, `modules/systemd/interface.md`). "
           "B (출처: modules/systemd/guide.md). "
           "C (출처: modules/systemd/raw/systemd-service-man.md §[Unit]).")
    cites = pipelines.parse_citations(txt)
    assert cites == [
        "modules/systemd/guide.md",
        "modules/systemd/interface.md",
        "modules/systemd/raw/systemd-service-man.md §[Unit]",
    ]


def test_run_tool_dispatch():
    assert "modules/payments/overview.md" in llm.run_tool("list_pages", {})
    assert "결제" in llm.run_tool("read_page", {"path": "modules/payments/overview.md"})
    assert "오류" in llm.run_tool("read_page", {"path": "../../etc/passwd"})
    assert "overview" in llm.run_tool("search", {"q": "결제"})
