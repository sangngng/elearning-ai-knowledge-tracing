"""HTTP routes of the course assistant.

This service is internal: only the back end calls it, after it has authenticated the
user and checked that the user may read the class. The service therefore trusts the
``class_id`` it receives and never returns material from any other class. When
``AI_SERVICE_TOKEN`` is set, every call must send it in the ``X-Internal-Token`` header.
"""

from __future__ import annotations

import hmac
import json
import os
from functools import lru_cache
from typing import Iterator, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator

from rag.config import get_settings
from rag.embedding import SentenceTransformerEmbedder
from rag.extract import UnsupportedMaterialError
from rag.llm import LLMError, create_llm
from rag.pipeline import MaterialFileMissing, NoTextExtracted, RagPipeline
from rag.store import VectorStore


def require_internal_token(x_internal_token: Optional[str] = Header(default=None)) -> None:
    expected = os.environ.get("AI_SERVICE_TOKEN", "")
    if expected and not hmac.compare_digest(expected, x_internal_token or ""):
        raise HTTPException(status_code=401, detail="Missing or invalid internal token")


router = APIRouter(prefix="/v1", tags=["course assistant"], dependencies=[Depends(require_internal_token)])


@lru_cache
def get_pipeline() -> RagPipeline:
    settings = get_settings()
    return RagPipeline(
        settings, VectorStore(settings.database_url), SentenceTransformerEmbedder(settings), create_llm(settings)
    )


class AskRequest(BaseModel):
    class_id: UUID
    question: str = Field(min_length=1, max_length=1000)
    session_ids: Optional[List[UUID]] = Field(
        default=None, description="Optional: restrict retrieval to these sessions of the class"
    )

    @field_validator("question")
    @classmethod
    def strip_question(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("question must not be blank")
        return value


def _sessions(request: AskRequest) -> list[str] | None:
    return [str(s) for s in request.session_ids] if request.session_ids else None


@router.get("/config")
def rag_config(pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    """Effective retrieval settings, for the report and the demo slide."""
    s = pipeline.settings
    return {
        "embedding_model": s.embedding_model,
        "llm_provider": s.llm_provider,
        "llm_model": s.llm_model,
        "top_k": s.top_k,
        "min_similarity": s.min_similarity,
        "relative_margin": s.relative_margin,
        "merge_duplicate_pages": s.merge_duplicate_pages,
        "candidate_k": s.candidate_k,
        "chunk_max_chars": s.chunk_max_chars,
        "chunk_overlap_chars": s.chunk_overlap_chars,
    }


@router.post("/materials/{material_id}/ingest")
def ingest_material(material_id: UUID, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    material = pipeline.store.get_material(material_id)
    if material is None:
        raise HTTPException(status_code=404, detail="Material not found")
    try:
        result = pipeline.ingest(material)
    except MaterialFileMissing as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except UnsupportedMaterialError as error:
        raise HTTPException(status_code=415, detail=str(error)) from error
    except NoTextExtracted as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return result.__dict__


@router.delete("/materials/{material_id}/chunks")
def delete_material_chunks(material_id: UUID, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    return {"material_id": str(material_id), "deleted": pipeline.store.delete_chunks(str(material_id))}


@router.get("/materials/{material_id}/chunks")
def list_material_chunks(
    material_id: UUID,
    limit: int = Query(default=20, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    pipeline: RagPipeline = Depends(get_pipeline),
) -> dict:
    material = pipeline.store.get_material(material_id)
    if material is None:
        raise HTTPException(status_code=404, detail="Material not found")
    total, rows = pipeline.store.material_chunks(str(material_id), limit, offset)
    return {"material": material.__dict__ | {"storage_key": None}, "total": total, "chunks": rows}


@router.post("/classes/{class_id}/ingest")
def ingest_class(class_id: UUID, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    results, errors = [], []
    for material in pipeline.store.list_class_materials(class_id):
        try:
            results.append(pipeline.ingest(material).__dict__)
        except (MaterialFileMissing, UnsupportedMaterialError, NoTextExtracted) as error:
            errors.append({"material_id": material.material_id, "title": material.title, "error": str(error)})
    return {"class_id": str(class_id), "ingested": results, "errors": errors}


@router.get("/classes/{class_id}/index")
def class_index(class_id: UUID, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    return {"class_id": str(class_id), "materials": pipeline.store.class_index_status(str(class_id))}


@router.post("/retrieve")
def retrieve(request: AskRequest, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    """Retrieval only (no language model): for threshold calibration and debugging."""
    hits, passages = pipeline.retrieve(str(request.class_id), request.question, _sessions(request))
    kept = {hit.chunk_id for hit in passages}
    return {
        "best_similarity": hits[0].similarity if hits else None,
        "would_refuse": not passages,
        "hits": [
            {**{k: v for k, v in hit.__dict__.items() if k != "content"}, "excerpt": hit.content[:200],
             "passes_gate": hit.chunk_id in kept}
            for hit in hits
        ],
    }


@router.post("/ask")
def ask(request: AskRequest, pipeline: RagPipeline = Depends(get_pipeline)) -> dict:
    try:
        return pipeline.answer(str(request.class_id), request.question, _sessions(request)).to_dict()
    except LLMError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@router.post("/ask/stream")
def ask_stream(request: AskRequest, pipeline: RagPipeline = Depends(get_pipeline)) -> StreamingResponse:
    """Server-sent events: ``token`` events with text pieces, then one ``done`` event
    whose data is the same JSON object that POST /v1/ask returns (or ``error``)."""

    def events() -> Iterator[str]:
        try:
            for kind, payload in pipeline.stream_answer(str(request.class_id), request.question, _sessions(request)):
                data = payload.to_dict() if kind == "done" else {"text": payload}
                yield f"event: {kind}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"
        except LLMError as error:
            yield f"event: error\ndata: {json.dumps({'detail': str(error)})}\n\n"

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})
