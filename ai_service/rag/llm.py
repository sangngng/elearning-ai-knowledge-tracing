"""Language-model access behind a small interface.

Only the local Ollama provider is implemented. Another provider (for example a hosted
API in HK262) only needs a class with the same two methods and an entry in
``create_llm``; retrieval, refusal and citations do not change.
"""

from __future__ import annotations

import json
from typing import Iterator, Protocol

import httpx

from .config import Settings


class LLMError(RuntimeError):
    pass


class LLM(Protocol):
    model: str

    def chat(self, system: str, user: str) -> str: ...

    def stream_chat(self, system: str, user: str) -> Iterator[str]: ...


class OllamaLLM:
    def __init__(self, settings: Settings) -> None:
        self.model = settings.llm_model
        self._url = settings.ollama_url.rstrip("/") + "/api/chat"
        self._timeout = settings.llm_timeout_seconds
        self._options = {
            "temperature": settings.llm_temperature,
            "num_predict": settings.llm_max_tokens,
            "num_ctx": settings.llm_context_tokens,
        }

    def _payload(self, system: str, user: str, stream: bool) -> dict:
        return {
            "model": self.model,
            "stream": stream,
            "options": self._options,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        }

    def chat(self, system: str, user: str) -> str:
        try:
            response = httpx.post(self._url, json=self._payload(system, user, False), timeout=self._timeout)
            response.raise_for_status()
        except httpx.HTTPError as error:
            raise LLMError(f"Ollama request failed: {error}") from error
        return response.json().get("message", {}).get("content", "")

    def stream_chat(self, system: str, user: str) -> Iterator[str]:
        try:
            with httpx.stream(
                "POST", self._url, json=self._payload(system, user, True), timeout=self._timeout
            ) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if not line:
                        continue
                    data = json.loads(line)
                    piece = data.get("message", {}).get("content", "")
                    if piece:
                        yield piece
                    if data.get("done"):
                        break
        except httpx.HTTPError as error:
            raise LLMError(f"Ollama request failed: {error}") from error


def create_llm(settings: Settings) -> LLM:
    if settings.llm_provider == "ollama":
        return OllamaLLM(settings)
    raise ValueError(f"Unknown LLM_PROVIDER '{settings.llm_provider}' (supported: ollama)")
