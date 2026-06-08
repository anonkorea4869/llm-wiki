"""테스트는 시스템 임시 디렉토리의 격리된 vault에서 동작 — 실제 data/ 를 건드리지 않는다.

WIKI_DATA_DIR 는 config 가 import 시점에 읽으므로, 어떤 app/* import 보다 먼저 설정해야 한다.
"""
import os
import shutil
import tempfile
import textwrap
from pathlib import Path

import pytest

_TMP = Path(tempfile.gettempdir()) / "llm_wiki_test_vault"
os.environ["WIKI_DATA_DIR"] = str(_TMP)


def _seed(root: Path) -> None:
    (root / "modules/payments/raw").mkdir(parents=True, exist_ok=True)
    (root / "_shared/concepts").mkdir(parents=True, exist_ok=True)
    (root / "SCHEMA.md").write_text("# SCHEMA\n", encoding="utf-8")
    (root / "modules/payments/overview.md").write_text(
        textwrap.dedent("""\
            ---
            type: overview
            module: payments
            audience: newcomer
            title: 결제 개요
            tags: [payment]
            updated: 2026-06-08
            ---
            결제 모듈. [[idempotency]] 참조. (출처: modules/payments/raw/spec.md)
            """),
        encoding="utf-8",
    )
    (root / "modules/payments/raw/spec.md").write_text("PG 스펙 원본\n", encoding="utf-8")
    (root / "_shared/concepts/idempotency.md").write_text(
        textwrap.dedent("""\
            ---
            type: concept
            audience: developer
            title: 멱등성
            updated: 2026-06-08
            ---
            멱등성 개념.
            """),
        encoding="utf-8",
    )


@pytest.fixture(autouse=True)
def fresh_vault():
    shutil.rmtree(_TMP, ignore_errors=True)
    _TMP.mkdir(parents=True)
    _seed(_TMP)
    yield
    shutil.rmtree(_TMP, ignore_errors=True)
