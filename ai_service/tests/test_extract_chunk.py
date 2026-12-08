from pathlib import Path

import pytest

from rag.chunking import chunk_pages
from rag.extract import PageText, UnsupportedMaterialError, extract_pages, normalize_text, strip_repeated_lines


def test_normalize_folds_ligatures_and_spaces():
    assert normalize_text("Deﬁnition   of a  list\n\n  x ") == "Definition of a list\nx"


def test_repeated_sidebar_lines_are_removed_but_content_kept():
    topics = ["Stack push", "Queue enqueue", "Tree height", "Heap insert", "Graph BFS",
              "Hash probe", "Sort merge", "List append", "AVL rotate", "B-Tree split"]
    pages = [PageText(n, f"Course sidebar\nTopic menu\nSlide footer.{n}\n{topics[n - 1]}") for n in range(1, 11)]
    cleaned = strip_repeated_lines(pages, 0.6)
    assert [p.text for p in cleaned[:2]] == ["Stack push", "Queue enqueue"]


def test_short_documents_keep_every_line():
    pages = [PageText(1, "Title\nA"), PageText(2, "Title\nB")]
    assert strip_repeated_lines(pages, 0.6) == pages


def test_chunks_stay_inside_their_page_and_respect_size():
    long_page = "\n".join(f"line {i} " + "x" * 60 for i in range(60))
    chunks = chunk_pages([PageText(3, long_page), PageText(4, "short page with enough characters to keep")], 500, 100, 10)
    assert {c.page_number for c in chunks} == {3, 4}
    assert all(len(c.content) <= 500 for c in chunks)
    assert [c.chunk_index for c in chunks] == list(range(len(chunks)))
    page3 = [c.content for c in chunks if c.page_number == 3]
    assert page3[1].splitlines()[0] in page3[0]  # overlap carries the previous line


def test_chunker_rejects_overlap_not_smaller_than_size():
    with pytest.raises(ValueError):
        chunk_pages([PageText(1, "x" * 100)], 100, 100)


def test_unsupported_extension(tmp_path):
    path = tmp_path / "notes.docx"
    path.write_bytes(b"x")
    with pytest.raises(UnsupportedMaterialError):
        extract_pages(path)


def test_real_co2003_pdf_keeps_page_numbers(materials_dir):
    pages = extract_pages(materials_dir / "CO2003_Ch01_Basic-Concepts_Recursion_Complexity.pdf")
    page17 = next(p for p in pages if p.page_number == 17)
    assert "Base case" in page17.text and "General case" in page17.text
    assert "P and NP Problems" not in page17.text  # Beamer sidebar removed


def test_pptx_extraction_with_notes(tmp_path):
    from pptx import Presentation
    from pptx.util import Inches

    deck = Presentation()
    for title, body in [("Stack", "A stack is a LIFO list."), ("Queue", "A queue is a FIFO list.")]:
        slide = deck.slides.add_slide(deck.slide_layouts[1])
        slide.shapes.title.text = title
        slide.placeholders[1].text = body
        slide.notes_slide.notes_text_frame.text = f"Speaker note about {title}"
    path = tmp_path / "lists.pptx"
    deck.save(path)
    pages = extract_pages(path)
    assert [p.page_number for p in pages] == [1, 2]
    assert "LIFO" in pages[0].text and "Speaker note about Queue" in pages[1].text
