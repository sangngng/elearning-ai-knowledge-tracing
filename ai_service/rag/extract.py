"""Text extraction from course materials (PDF and PPTX), one record per page or slide.

Lecture slides built with Beamer or a PowerPoint master repeat the same navigation
sidebar, header and footer on every page. That text carries no content but would
dominate every embedding, so lines that recur on most pages of a document are removed
before chunking (see ``strip_repeated_lines``).
"""

from __future__ import annotations

import re
import unicodedata
from collections import Counter
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class PageText:
    page_number: int  # 1-based page (PDF) or slide (PPTX) number
    text: str


class UnsupportedMaterialError(ValueError):
    pass


_WHITESPACE = re.compile(r"[ \t ]+")
_DIGITS = re.compile(r"\d+")


def normalize_text(text: str) -> str:
    """NFKC folds ligatures such as 'ﬁ' into 'fi'; whitespace is collapsed per line."""
    text = unicodedata.normalize("NFKC", text).replace("\x00", "")
    lines = [_WHITESPACE.sub(" ", line).strip() for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def _line_key(line: str) -> str:
    # Page counters such as "Basic concepts on DSA.16" differ only in their digits.
    return _DIGITS.sub("#", line.lower())


def strip_repeated_lines(pages: list[PageText], page_ratio: float) -> list[PageText]:
    """Drop lines that appear on at least ``page_ratio`` of the pages of one document."""
    if len(pages) < 4:
        return pages
    counts: Counter[str] = Counter()
    for page in pages:
        counts.update({_line_key(line) for line in page.text.splitlines()})
    limit = max(3, int(len(pages) * page_ratio))
    repeated = {key for key, count in counts.items() if count >= limit}
    cleaned = []
    for page in pages:
        kept = [line for line in page.text.splitlines() if _line_key(line) not in repeated]
        cleaned.append(PageText(page.page_number, "\n".join(kept)))
    return cleaned


def extract_pdf(path: Path) -> list[PageText]:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    return [
        PageText(index + 1, normalize_text(page.extract_text() or ""))
        for index, page in enumerate(reader.pages)
    ]


def extract_pptx(path: Path) -> list[PageText]:
    from pptx import Presentation

    presentation = Presentation(str(path))
    pages = []
    for index, slide in enumerate(presentation.slides):
        parts: list[str] = []
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False) and shape.has_text_frame:
                parts.append(shape.text_frame.text)
            if getattr(shape, "has_table", False) and shape.has_table:
                for row in shape.table.rows:
                    parts.append(" | ".join(cell.text for cell in row.cells))
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame is not None:
            notes = slide.notes_slide.notes_text_frame.text
            if notes.strip():
                parts.append(notes)
        pages.append(PageText(index + 1, normalize_text("\n".join(parts))))
    return pages


def extract_pages(path: Path, page_ratio: float = 0.6) -> list[PageText]:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        pages = extract_pdf(path)
    elif suffix == ".pptx":
        pages = extract_pptx(path)
    else:
        raise UnsupportedMaterialError(f"Unsupported material type: {suffix or 'no extension'}")
    return [page for page in strip_repeated_lines(pages, page_ratio) if page.text.strip()]
