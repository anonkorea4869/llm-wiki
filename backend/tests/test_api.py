from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_list_and_get_page():
    r = client.get("/api/pages")
    assert r.status_code == 200
    assert "modules/payments/overview.md" in {p["path"] for p in r.json()["pages"]}
    r2 = client.get("/api/pages/modules/payments/overview.md")
    assert r2.status_code == 200
    assert r2.json()["frontmatter"]["module"] == "payments"


def test_put_and_delete_page():
    rel = "/api/pages/modules/payments/features/x.md"
    body = {"content": "---\ntype: feature\ntitle: T\naudience: developer\nmodule: payments\nupdated: 2026-06-08\n---\nbody"}
    assert client.put(rel, json=body).status_code == 200
    assert client.get(rel).status_code == 200
    assert client.delete(rel).status_code == 200
    assert client.get(rel).status_code == 404


def test_put_raw_path_rejected():
    r = client.put("/api/pages/modules/payments/raw/x.md", json={"content": "x"})
    assert r.status_code == 400


def test_search_endpoint():
    r = client.get("/api/search", params={"q": "결제"})
    assert r.status_code == 200
    assert any(x["path"] == "modules/payments/overview.md" for x in r.json()["results"])


def test_raw_list_and_upload():
    assert client.post("/api/raw", json={"module": "payments", "filename": "up.md", "content": "raw"}).status_code == 200
    assert any(x["path"] == "modules/payments/raw/up.md" for x in client.get("/api/raw").json()["raw"])


def test_dirs_list_and_create():
    assert client.post("/api/dirs", json={"path": "modules/payments/cases"}).status_code == 200
    assert "modules/payments/cases" in client.get("/api/dirs").json()["dirs"]


def test_dir_create_raw_rejected():
    assert client.post("/api/dirs", json={"path": "modules/payments/raw"}).status_code == 400
