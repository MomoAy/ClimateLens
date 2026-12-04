from sqlalchemy import cast, func, select
from sqlalchemy.dialects.postgresql import REGCONFIG

from database.models import Chunk, Document

# Must match the configuration of the generated column chunks.tsv.
TS_CONFIG = "english"
HEADLINE_OPTIONS = "StartSel=<mark>, StopSel=</mark>, MaxWords=35, MinWords=15, MaxFragments=2"


def websearch_tsquery(query):
    return func.websearch_to_tsquery(cast(TS_CONFIG, REGCONFIG), query)


def keyword_search(session, query, k=10):
    """Full-text search over the chunks, best matches first.

    Accepts the web search syntax: "sea level" (phrase), -ocean (exclude), or.
    Returns a list of dicts: chunk_id, document_title, url, text, headline, score.
    """
    tsquery = websearch_tsquery(query)
    score = func.ts_rank_cd(Chunk.tsv, tsquery).label("score")

    # Rank and cut to k first, so that ts_headline (slow) only runs on k rows.
    top = (
        select(
            Chunk.id.label("chunk_id"),
            Document.title.label("document_title"),
            Document.url,
            Chunk.text,
            score,
        )
        .join(Document, Chunk.document_id == Document.id)
        .where(Chunk.tsv.op("@@")(tsquery))
        .order_by(score.desc(), Chunk.id)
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
