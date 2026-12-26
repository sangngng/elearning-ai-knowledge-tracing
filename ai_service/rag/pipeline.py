"""Ingestion and question answering for the course assistant.

Answering follows three gates, so the assistant only speaks from the class materials:

1. Retrieval gate: if no chunk of the class reaches ``RAG_MIN_SIMILARITY`` the
   assistant refuses without calling the language model.
2. Prompt gate: the model sees only the retrieved passages and is told to reply with
   a fixed marker when they do not contain the answer.
3. Output gate: a reply that contains the marker anywhere becomes a refusal, because a
   small model sometimes copies a loosely related passage and then adds the marker.

Every answer carries citations (material, session, page) of the passages it used.
"""

from __future__ import annotations

import re
import time
from dataclasses import asdict, dataclass, field, replace
from pathlib import Path
from typing import Iterator, Sequence

from .chunking import chunk_pages
from .config import Settings
from .embedding import Embedder
from .extract import extract_pages
from .llm import LLM
from .store import MaterialRecord, RetrievedChunk, VectorStore

NOT_FOUND_MARKER = "NOT_IN_MATERIALS"

SYSTEM_PROMPT = f"""You are the course assistant of a university learning system.
Answer ONLY with information found in the numbered course material passages given by the user.
Rules:
- Do not use outside knowledge, do not guess, and do not invent facts, formulas, code or page numbers.
- If the passages do not contain the answer, reply with exactly {NOT_FOUND_MARKER} and nothing else.
- After each sentence that uses a passage, cite it with its number in square brackets, for example [1] or [2][3].
- Reply in the same language as the question. Keep technical terms as they appear in the passages.
- Be concise: at most about 150 words unless the question asks for steps or a list."""

REFUSAL_EN = (
    "The course materials available to this class do not contain an answer to this question, "
    "so I cannot answer it. Please ask your instructor or check the session materials."
)
REFUSAL_VI = (
    "Tài liệu môn học hiện có của lớp không chứa câu trả lời cho câu hỏi này, nên mình không thể trả lời. "
    "Bạn hãy hỏi giảng viên hoặc xem lại tài liệu các buổi học."
)
_VIETNAMESE = re.compile(
    r"[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", re.IGNORECASE
)
_CITATION = re.compile(r"\[(\d{1,2})\]")


def refusal_message(question: str) -> str:
    return REFUSAL_VI if _VIETNAMESE.search(question) else REFUSAL_EN


@dataclass
class Citation:
    ref: int
    material_id: str
    material_title: str
    original_filename: str | None
    session_number: int
    session_title: str
    page_number: int | None
    similarity: float
    excerpt: str
    page_end: int | None = None  # set when the same slide text spans several pages


@dataclass
class Answer:
    answer: str
    refused: bool
    refusal_reason: str | None
    citations: list[Citation] = field(default_factory=list)
    best_similarity: float | None = None
    model: str | None = None
    retrieval_ms: int = 0
    generation_ms: int = 0
    latency_ms: int = 0

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class IngestResult:
    material_id: str
    title: str
    pages: int
    chunks: int
    duration_ms: int


class MaterialFileMissing(FileNotFoundError):
    pass


class NoTextExtracted(ValueError):
    """The file has no text layer (for example scanned pages); nothing was indexed."""


def _embedding_text(material: MaterialRecord, content: str) -> str:
    # The title gives short slides ("Definition ...") the topic they belong to.
    return f"{material.title}\n{content}"


def merge_duplicate_pages(hits: Sequence[RetrievedChunk]) -> list[RetrievedChunk]:
    """Merge chunks with identical text on consecutive pages of one material.

    Order by similarity is kept. The merged chunk points at the first page of the run and
    ``page_end`` holds the last one. The same text on pages that are not next to each other
    stays separate, so a page range never covers unrelated pages.
    """
    groups: dict[tuple[str, str], list[RetrievedChunk]] = {}
    for hit in hits:
        if hit.page_number is not None:
            groups.setdefault((hit.material_id, hit.content), []).append(hit)
    merged: dict[str, RetrievedChunk] = {}
    dropped: set[str] = set()
    for group in groups.values():
        by_page = sorted(group, key=lambda hit: hit.page_number)
        runs = [[by_page[0]]]
        for hit in by_page[1:]:
            if hit.page_number <= runs[-1][-1].page_number + 1:
                runs[-1].append(hit)
            else:
                runs.append([hit])
        for run in runs:
            first, last = run[0].page_number, run[-1].page_number
            if first == last:
                continue
            # The run takes the place of its best-ranked member.
            best = next(hit for hit in group if any(hit is member for member in run))
            merged[best.chunk_id] = replace(best, page_number=first, page_end=last)
            dropped.update(hit.chunk_id for hit in run if hit is not best)
    return [merged.get(hit.chunk_id, hit) for hit in hits if hit.chunk_id not in dropped]


class RagPipeline:
    def __init__(self, settings: Settings, store: VectorStore, embedder: Embedder, llm: LLM) -> None:
        self.settings = settings
        self.store = store
        self.embedder = embedder
        self.llm = llm

    # ---------------------------------------------------------------- ingestion
    def material_path(self, material: MaterialRecord) -> Path:
        if not material.storage_key:
            raise MaterialFileMissing(f"Material {material.material_id} has no stored file")
        root = Path(self.settings.material_storage_dir).resolve()
        path = (root / material.storage_key).resolve()
        if root not in path.parents:
            raise MaterialFileMissing("Storage key points outside the material storage directory")
        if not path.is_file():
            raise MaterialFileMissing(f"File {material.storage_key} not found in {root}")
        return path

    def ingest(self, material: MaterialRecord) -> IngestResult:
        started = time.perf_counter()
        pages = extract_pages(self.material_path(material), self.settings.boilerplate_page_ratio)
        chunks = chunk_pages(
            pages,
            self.settings.chunk_max_chars,
            self.settings.chunk_overlap_chars,
            self.settings.chunk_min_chars,
        )
        if not chunks:
            raise NoTextExtracted(
                f"No text could be extracted from '{material.title}' (scanned or image-only file?)"
            )
        vectors = self.embedder.embed_documents([_embedding_text(material, c.content) for c in chunks])
        self.store.replace_chunks(material.material_id, chunks, vectors)
        return IngestResult(
            material.material_id,
            material.title,
            len(pages),
            len(chunks),
            int((time.perf_counter() - started) * 1000),
        )

    # ---------------------------------------------------------------- retrieval
    def retrieve(
        self, class_id: str, question: str, session_ids: Sequence[str] | None = None
    ) -> tuple[list[RetrievedChunk], list[RetrievedChunk]]:
        """Return (all retrieved chunks, chunks that pass the similarity gates)."""
        top_k = self.settings.top_k
        merge = self.settings.merge_duplicate_pages
        limit = max(top_k, self.settings.candidate_k) if merge else top_k
        hits = self.store.search(class_id, self.embedder.embed_query(question), limit, session_ids)
        if merge:
            hits = merge_duplicate_pages(hits)[:top_k]
        if not hits or hits[0].similarity < self.settings.min_similarity:
            return hits, []
        floor = max(self.settings.min_similarity, hits[0].similarity - self.settings.relative_margin)
        return hits, [hit for hit in hits if hit.similarity >= floor]

    @staticmethod
    def build_user_prompt(question: str, passages: Sequence[RetrievedChunk]) -> str:
        blocks = []
        for number, chunk in enumerate(passages, start=1):
            page = f", page {chunk.page_number}" if chunk.page_number else ""
            if chunk.page_end:
                page = f", pages {chunk.page_number}-{chunk.page_end}"
            blocks.append(
                f"[{number}] {chunk.material_title} (session {chunk.session_number}{page})\n{chunk.content}"
            )
        return "Course material passages:\n\n" + "\n\n".join(blocks) + f"\n\nQuestion: {question}"

    @staticmethod
    def _citations(answer_text: str, passages: Sequence[RetrievedChunk]) -> list[Citation]:
        referenced = sorted({int(n) for n in _CITATION.findall(answer_text) if 1 <= int(n) <= len(passages)})
        # If the model forgot the markers, show every passage it was given.
        numbers = referenced or list(range(1, len(passages) + 1))
        citations = []
        for number in numbers:
            chunk = passages[number - 1]
            citations.append(
                Citation(
                    ref=number,
                    material_id=chunk.material_id,
                    material_title=chunk.material_title,
                    original_filename=chunk.original_filename,
                    session_number=chunk.session_number,
                    session_title=chunk.session_title,
                    page_number=chunk.page_number,
                    similarity=round(chunk.similarity, 4),
                    excerpt=chunk.content[:300],
                    page_end=chunk.page_end,
                )
            )
        return citations

    @staticmethod
    def _is_not_found(text: str) -> bool:
        return NOT_FOUND_MARKER in text.upper()

    @staticmethod
    def _held_back(text: str) -> int:
        """Length of the end of ``text`` that could be the start of the marker."""
        upper = text.upper()
        return next(
            (size for size in range(min(len(upper), len(NOT_FOUND_MARKER)), 0, -1)
             if NOT_FOUND_MARKER.startswith(upper[-size:])),
            0,
        )

    # ---------------------------------------------------------------- answering
    def answer(self, class_id: str, question: str, session_ids: Sequence[str] | None = None) -> Answer:
        started = time.perf_counter()
        hits, passages = self.retrieve(class_id, question, session_ids)
        retrieval_ms = int((time.perf_counter() - started) * 1000)
        best = hits[0].similarity if hits else None
        if not passages:
            return Answer(
                refusal_message(question), True, "no_relevant_material", [], best, None,
                retrieval_ms, 0, retrieval_ms,
            )
        generation_started = time.perf_counter()
        text = self.llm.chat(SYSTEM_PROMPT, self.build_user_prompt(question, passages)).strip()
        generation_ms = int((time.perf_counter() - generation_started) * 1000)
        latency_ms = int((time.perf_counter() - started) * 1000)
        if not text or self._is_not_found(text):
            return Answer(
                refusal_message(question), True, "model_found_no_answer", [], best, self.llm.model,
                retrieval_ms, generation_ms, latency_ms,
            )
        return Answer(
            text, False, None, self._citations(text, passages), best, self.llm.model,
            retrieval_ms, generation_ms, latency_ms,
        )

    def stream_answer(
        self, class_id: str, question: str, session_ids: Sequence[str] | None = None
    ) -> Iterator[tuple[str, object]]:
        """Yield ("token", str) events while generating, then one ("done", Answer)."""
        started = time.perf_counter()
        hits, passages = self.retrieve(class_id, question, session_ids)
        retrieval_ms = int((time.perf_counter() - started) * 1000)
        best = hits[0].similarity if hits else None
        if not passages:
            yield "done", Answer(
                refusal_message(question), True, "no_relevant_material", [], best, None,
                retrieval_ms, 0, retrieval_ms,
            )
            return
        generation_started = time.perf_counter()
        buffer = ""
        sent = 0
        for piece in self.llm.stream_chat(SYSTEM_PROMPT, self.build_user_prompt(question, passages)):
            buffer += piece
            if self._is_not_found(buffer):
                continue
            # Hold back characters that may turn out to be the beginning of the marker.
            ready = len(buffer) - self._held_back(buffer)
            if ready > sent:
                yield "token", buffer[sent:ready]
                sent = ready
        text = buffer.strip()
        generation_ms = int((time.perf_counter() - generation_started) * 1000)
        latency_ms = int((time.perf_counter() - started) * 1000)
        if not text or self._is_not_found(text):
            yield "done", Answer(
                refusal_message(question), True, "model_found_no_answer", [], best, self.llm.model,
                retrieval_ms, generation_ms, latency_ms,
            )
            return
        if sent < len(buffer):
            yield "token", buffer[sent:]
        yield "done", Answer(
            text, False, None, self._citations(text, passages), best, self.llm.model,
            retrieval_ms, generation_ms, latency_ms,
        )
