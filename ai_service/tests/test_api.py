import json
import uuid

import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.rag_routes import get_pipeline
from rag.pipeline import RagPipeline

from conftest import HashingEmbedder, ScriptedLLM
from test_pipeline import PASSAGES, MemoryStore


@pytest.fixture
def client(settings):
    embedder = HashingEmbedder()
    pipeline = RagPipeline(settings, MemoryStore(embedder, PASSAGES), embedder, ScriptedLLM("A stack is LIFO [1]."))
    app.dependency_overrides[get_pipeline] = lambda: pipeline
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_ask_returns_answer_and_citations(client):
    response = client.post("/v1/ask", json={"class_id": str(uuid.uuid4()), "question": "What is a stack, last in first out?"})
    body = response.json()
    assert response.status_code == 200 and body["refused"] is False
    assert body["citations"][0]["page_number"] == 12 and "latency_ms" in body


def test_ask_validates_input(client):
    assert client.post("/v1/ask", json={"class_id": "not-a-uuid", "question": "x"}).status_code == 422
    assert client.post("/v1/ask", json={"class_id": str(uuid.uuid4()), "question": "   "}).status_code == 422


def test_stream_sends_done_event(client):
    with client.stream("POST", "/v1/ask/stream", json={"class_id": str(uuid.uuid4()), "question": "stack last in first out"}) as response:
        text = "".join(response.iter_text())
    events = [block for block in text.split("\n\n") if block]
    assert events[0].startswith("event: token")
    done = json.loads(events[-1].split("data: ", 1)[1])
    assert events[-1].startswith("event: done") and done["refused"] is False


def test_internal_token_is_enforced_when_configured(client, monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    payload = {"class_id": str(uuid.uuid4()), "question": "stack"}
    assert client.post("/v1/ask", json=payload).status_code == 401
    assert client.post("/v1/ask", json=payload, headers={"X-Internal-Token": "secret"}).status_code == 200
