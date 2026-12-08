"""Split page text into chunks that never cross a page boundary.

Keeping every chunk inside one page means each retrieved passage can be cited with an
exact page (or slide) number. A slide usually fits in one chunk; a long page is cut at
line boundaries with a small overlap so a definition is not split from its context.
"""

from __future__ import annotations

from dataclasses import dataclass

from .extract import PageText


@dataclass(frozen=True)
class Chunk:
    chunk_index: int
    page_number: int
    content: str


def _split_page(text: str, max_chars: int, overlap_chars: int) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    pieces: list[str] = []
    current: list[str] = []
    length = 0
    for line in text.splitlines():
        while len(line) > max_chars:  # a single very long line: hard cut
            if current:
                pieces.append("\n".join(current))
                current, length = [], 0
            pieces.append(line[:max_chars])
            line = line[max_chars - overlap_chars:]
        if length + len(line) + 1 > max_chars and current:
            pieces.append("\n".join(current))
            tail: list[str] = []
            tail_length = 0
            for previous in reversed(current):
                if tail_length + len(previous) + 1 > overlap_chars:
                    break
                tail.insert(0, previous)
                tail_length += len(previous) + 1
            current, length = tail, tail_length
        current.append(line)
        length += len(line) + 1
    if current:
        pieces.append("\n".join(current))
    return pieces


def chunk_pages(
    pages: list[PageText], max_chars: int = 1200, overlap_chars: int = 150, min_chars: int = 40
) -> list[Chunk]:
    if overlap_chars >= max_chars:
        raise ValueError("chunk overlap must be smaller than the chunk size")
    chunks: list[Chunk] = []
    for page in pages:
        for piece in _split_page(page.text.strip(), max_chars, overlap_chars):
            piece = piece.strip()
            if len(piece) < min_chars:
                continue
            chunks.append(Chunk(len(chunks), page.page_number, piece))
    return chunks
