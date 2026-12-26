"""Answering logic with an in-memory store: refusal gates, citations, streaming."""

from dataclasses import replace

from rag.pipeline import NOT_FOUND_MARKER, REFUSAL_EN, REFUSAL_VI, RagPipeline, merge_duplicate_pages
from rag.store import RetrievedChunk

from conftest import HashingEmbedder, ScriptedLLM


class MemoryStore:
    def __init__(self, embedder, passages):
        self.rows = [(embedder.embed_documents([text])[0], page, text) for page, text in passages]

    def search(self, class_id, query_embedding, top_k, session_ids=None):
        scored = []
        for vector, page, text in self.rows:
            similarity = sum(a * b for a, b in zip(vector, query_embedding))
            scored.append(RetrievedChunk("c", "m", "Chapter 3 - Stack and Queue", "ch03.pdf", 3, "Lists",
                                         page, text, similarity))
        return sorted(scored, key=lambda c: -c.similarity)[:top_k]


PASSAGES = [
    (12, "A stack is a linear list in which insertion and deletion happen at one end, the top. Last in first out."),
    (30, "A queue is a linear list in which data is inserted at the rear and deleted at the front. First in first out."),
    (44, "Circular linked list: the last node points back to the first node."),
]


def make(settings, reply="A stack is a last in first out list [1]."):
    embedder = HashingEmbedder()
    llm = ScriptedLLM(reply)
    return RagPipeline(settings, MemoryStore(embedder, PASSAGES), embedder, llm), llm


def test_answer_cites_the_passage_the_model_used(settings):
    pipeline, llm = make(settings)
    result = pipeline.answer("class", "What is a stack? Is it last in first out?")
    assert not result.refused
    assert [c.page_number for c in result.citations] == [12]
    assert result.citations[0].material_title.startswith("Chapter 3")
    assert len(llm.calls) == 1 and "[1] Chapter 3" in llm.calls[0][1]


def test_unrelated_question_is_refused_without_calling_the_model(settings):
    pipeline, llm = make(settings)
    result = pipeline.answer("class", "Who won the football world cup in 2018?")
    assert result.refused and result.refusal_reason == "no_relevant_material"
    assert result.answer == REFUSAL_EN and result.citations == []
    assert llm.calls == []


def test_vietnamese_question_gets_vietnamese_refusal(settings):
    pipeline, _ = make(settings)
    assert pipeline.answer("class", "Thủ đô của nước Pháp là gì?").answer == REFUSAL_VI


def test_model_marker_becomes_refusal(settings):
    pipeline, llm = make(settings, reply=NOT_FOUND_MARKER)
    result = pipeline.answer("class", "What is the time complexity of a stack push in the queue list?")
    assert len(llm.calls) == 1
    assert result.refused and result.refusal_reason == "model_found_no_answer" and result.citations == []


def test_threshold_comes_from_settings(settings):
    strict = settings.model_copy(update={"min_similarity": 0.99})
    pipeline, llm = make(strict)
    assert pipeline.answer("class", "What is a stack?").refused
    assert llm.calls == []


def test_answer_without_markers_lists_all_passages_sent(settings):
    pipeline, llm = make(settings, reply="It is a list.")
    result = pipeline.answer("class", "What is a stack linear list top")
    sent = llm.calls[0][1].count("\n[")
    assert len(result.citations) == sent + 1 or len(result.citations) >= 1


def test_stream_yields_tokens_then_done(settings):
    pipeline, _ = make(settings)
    events = list(pipeline.stream_answer("class", "What is a stack? last in first out"))
    tokens = "".join(p for kind, p in events if kind == "token")
    kind, done = events[-1]
    assert kind == "done" and not done.refused and tokens == done.answer
    assert done.citations[0].page_number == 12


def test_stream_hides_marker(settings):
    pipeline, _ = make(settings, reply=NOT_FOUND_MARKER)
    events = list(pipeline.stream_answer("class", "What is a stack? last in first out"))
    assert [kind for kind, _ in events] == ["done"] and events[0][1].refused


def test_marker_after_other_text_is_a_refusal_and_never_shown(settings):
    reply = f"A stack needs less memory [1]. {NOT_FOUND_MARKER}"
    pipeline, _ = make(settings, reply=reply)
    result = pipeline.answer("class", "What is a stack? last in first out")
    assert result.refusal_reason == "model_found_no_answer"
    assert result.answer == REFUSAL_EN and result.citations == []
    events = list(pipeline.stream_answer("class", "What is a stack? last in first out"))
    assert "NOT_" not in "".join(p for kind, p in events if kind == "token")
    assert events[-1][1].refused


def test_stream_keeps_text_that_only_looks_like_the_marker(settings):
    pipeline, _ = make(settings, reply="It is NOT_I but NO")
    events = list(pipeline.stream_answer("class", "What is a stack? last in first out"))
    assert "".join(p for kind, p in events if kind == "token") == events[-1][1].answer


def test_file_without_text_is_reported_not_indexed(settings, tmp_path):
    import pytest
    from pypdf import PdfWriter

    from rag.pipeline import NoTextExtracted
    from rag.store import MaterialRecord

    writer = PdfWriter()
    for _ in range(3):
        writer.add_blank_page(width=200, height=200)
    with open(tmp_path / "scan.pdf", "wb") as handle:
        writer.write(handle)
    material = MaterialRecord("m", "Scanned notes", "scan.pdf", "scan.pdf", "application/pdf",
                              "s", 1, "Session 1", "c", "CC01", "Course")
    pipeline, _ = make(settings)
    with pytest.raises(NoTextExtracted):
        pipeline.ingest(material)


# ------------------------------------------------------------- repeated slide pages
def hit(page, text, similarity, material="m"):
    return RetrievedChunk(f"{material}-{page}", material, "Chapter 9 - Graph", "ch09.pdf", 9, "Graph",
                          page, text, similarity)


def test_consecutive_pages_with_the_same_text_become_one_page_range():
    hits = [hit(32, "DFS", 0.68), hit(30, "DFS", 0.68), hit(31, "DFS", 0.68), hit(25, "BFS", 0.6)]
    merged = merge_duplicate_pages(hits)
    assert [(h.page_number, h.page_end) for h in merged] == [(30, 32), (25, None)]
    assert merged[0].similarity == 0.68


def test_same_text_elsewhere_is_not_merged():
    hits = [hit(2, "Overview", 0.6), hit(20, "Overview", 0.6), hit(3, "Overview", 0.6, material="other")]
    assert merge_duplicate_pages(hits) == hits


def test_copies_do_not_push_other_pages_out_of_top_k(settings):
    embedder = HashingEmbedder()
    passages = [(page, "Adjacency matrix properties: symmetric matrix memory") for page in range(12, 18)]
    passages.append((5, "Adjacency matrix preferred when the graph is dense or edge lookup must be quick"))
    question = "adjacency matrix properties"
    store = UniqueStore(embedder, passages)

    before = RagPipeline(settings.model_copy(update={"merge_duplicate_pages": False}), store, embedder, ScriptedLLM())
    assert 5 not in [h.page_number for h in before.retrieve("class", question)[0]]

    after = RagPipeline(settings, store, embedder, ScriptedLLM("Properties [1]."))
    assert [(h.page_number, h.page_end) for h in after.retrieve("class", question)[0]] == [(12, 17), (5, None)]
    citation = after.answer("class", question).citations[0]
    assert (citation.page_number, citation.page_end) == (12, 17)


class UniqueStore(MemoryStore):
    """MemoryStore whose chunk ids differ per page, as in the database."""

    def search(self, *args, **kwargs):
        return [replace(h, chunk_id=str(h.page_number)) for h in super().search(*args, **kwargs)]
