import logging
import threading

from sqlalchemy import select, update

from database.models import Chunk

logger = logging.getLogger(__name__)

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
BATCH_SIZE = 64


_model = None
_model_lock = threading.Lock()


def get_model():
    """Load the embedding model once per process (thread-safe singleton)."""
    global _model
    with _model_lock:
        if _model is None:
            from sentence_transformers import SentenceTransformer

            logger.info("Loading embedding model %s", MODEL_NAME)
            _model = SentenceTransformer(MODEL_NAME, device="cpu")
    return _model


def encode(texts):
    """384-dim unit vectors: cosine similarity = dot product."""
    return get_model().encode(
        texts,
        batch_size=BATCH_SIZE,
        normalize_embeddings=True,
        show_progress_bar=False,
    )


def embed_missing_batch(session, batch_size=BATCH_SIZE):
    """Embed up to batch_size chunks whose embedding is NULL. Returns how many."""
    rows = session.execute(
        select(Chunk.id, Chunk.text)
        .where(Chunk.embedding.is_(None))
        .order_by(Chunk.id)
        .limit(batch_size)
    ).all()
    if not rows:
        return 0

    vectors = encode([text for _, text in rows])
    session.execute(
        update(Chunk),
        [
            {"id": chunk_id, "embedding": vector}
            for (chunk_id, _), vector in zip(rows, vectors)
        ],
    )
    return len(rows)
