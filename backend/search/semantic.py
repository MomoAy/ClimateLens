from sqlalchemy import cast, func, select
from sqlalchemy.dialects.postgresql import REGCONFIG

from database.models import Chunk, Document
from indexing.embed import encode
from search.keyword import HEADLINE_OPTIONS, TS_CONFIG, websearch_tsquery


def semantic_search(session, query, k=10):
    """Nearest passages to the query in embedding space (cosine).

    Same output as keyword_search; score = 1 - cosine distance (higher is better).
    """
    query_vector = encode([query])[0]
    distance = Chunk.embedding.cosine_distance(query_vector)

    # ORDER BY distance LIMIT k is what the HNSW index serves.
    top = (
        select(
            Chunk.id.label("chunk_id"),
            Document.title.label("document_title"),
            Document.url,
            Chunk.text,
            (1 - distance).label("score"),
        )
        .join(Document, Chunk.document_id == Document.id)
        .where(Chunk.embedding.is_not(None))
        .order_by(distance)
        .limit(k)
        .subquery()
    )

    headline = func.ts_headline(
        cast(TS_CONFIG, REGCONFIG), top.c.text, websearch_tsquery(query), HEADLINE_OPTIONS
    ).label("headline")

    stmt = select(
        top.c.chunk_id,
        top.c.document_title,
        top.c.url,
        top.c.text,
        headline,
        top.c.score,
    ).order_by(top.c.score.desc(), top.c.chunk_id)

    return [dict(row._mapping) for row in session.execute(stmt)]
