import re

MAX_WORDS = 200
OVERLAP_WORDS = 40

PARAGRAPH_SPLIT_RE = re.compile(r"\n\s*\n")


def _split_long(words, size):
    """Split a paragraph into pieces of at most `size` words."""
    return [words[i:i + size] for i in range(0, len(words), size)]


def chunk_text(text, max_words=MAX_WORDS, overlap=OVERLAP_WORDS):
    """Group paragraphs into passages of about max_words words.

    Each passage starts with the last `overlap` words of the previous one,
    so an idea cut between two passages can still be found.
    """
    # Pieces leave room for the overlap, so a passage never exceeds max_words.
    piece_size = max_words - overlap
    pieces = []
    for paragraph in PARAGRAPH_SPLIT_RE.split(text):
        words = paragraph.split()
        if words:
            pieces.extend(_split_long(words, piece_size))

    chunks = []
    current = []
    for piece in pieces:
        if current and len(current) + len(piece) > max_words:
            chunks.append(current)
            current = current[-overlap:]
        current = current + piece
    if current:
        chunks.append(current)

    return [" ".join(words) for words in chunks]
