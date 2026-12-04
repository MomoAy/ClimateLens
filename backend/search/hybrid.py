from search.keyword import keyword_search
from search.semantic import semantic_search

CANDIDATES = 50
K_RRF = 60


def hybrid_search(session, query, k=10):
    """Reciprocal Rank Fusion of the keyword and semantic rankings.

    score = sum over the two lists of 1 / (K_RRF + rank), rank starting at 1.
    Same output as keyword_search.
    """
    results = {}
    scores = {}
    for ranking in (
        keyword_search(session, query, CANDIDATES),
        semantic_search(session, query, CANDIDATES),
    ):
        for rank, result in enumerate(ranking, start=1):
            chunk_id = result["chunk_id"]
            # Keep the keyword headline when both lists have the passage.
            results.setdefault(chunk_id, result)
            scores[chunk_id] = scores.get(chunk_id, 0.0) + 1 / (K_RRF + rank)

    best = sorted(scores, key=lambda chunk_id: (-scores[chunk_id], chunk_id))[:k]
    return [{**results[chunk_id], "score": scores[chunk_id]} for chunk_id in best]
