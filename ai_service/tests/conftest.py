"""Shared test doubles. The real models (BGE-M3, Ollama) are not needed for these tests:
a hashing bag-of-words embedder stands in for BGE-M3 so retrieval can be checked
deterministically, and a scripted LLM stands in for Ollama."""

import hashlib
import math
import re
import sys
from pathlib import Path

import pytest

SERVICE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVICE_ROOT.parent
sys.path.insert(0, str(SERVICE_ROOT))

from rag.config import Settings  # noqa: E402

_WORD = re.compile(r"[a-z0-9]+")


class HashingEmbedder:
    dimension = 1024

    def _vector(self, text):
        vector = [0.0] * self.dimension
        for word in _WORD.findall(text.lower()):
            if len(word) < 3:
                continue
            index = int(hashlib.md5(word.encode()).hexdigest(), 16) % self.dimension
            vector[index] += 1.0
        norm = math.sqrt(sum(v * v for v in vector)) or 1.0
        return [v / norm for v in vector]

    def embed_documents(self, texts):
        return [self._vector(text) for text in texts]

    def embed_query(self, text):
        return self._vector(text)


class ScriptedLLM:
    model = "scripted-test-model"

    def __init__(self, reply="Answer from the passages [1]."):
        self.reply = reply
        self.calls = []

    def chat(self, system, user):
        self.calls.append((system, user))
        return self.reply

    def stream_chat(self, system, user):
        self.calls.append((system, user))
        for index in range(0, len(self.reply), 4):
            yield self.reply[index:index + 4]


@pytest.fixture
def settings(tmp_path):
    return Settings(MATERIAL_STORAGE_DIR=str(tmp_path), RAG_MIN_SIMILARITY=0.3, RAG_RELATIVE_MARGIN=0.2)


@pytest.fixture
def materials_dir():
    return REPO_ROOT / "materials" / "CO2003"
