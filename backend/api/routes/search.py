from typing import Annotated, Literal

from fastapi import APIRouter, Query

from api.deps import DbSession
from api.schemas import SearchResult
from search.hybrid import hybrid_search
from search.keyword import keyword_search
from search.semantic import semantic_search

router = APIRouter(tags=["search"])

SEARCH_FUNCTIONS = {
    "keyword": keyword_search,
    "semantic": semantic_search,
    "hybrid": hybrid_search,
}


@router.get("/search", response_model=list[SearchResult])
def search(
    db: DbSession,
    q: Annotated[str, Query(min_length=1, max_length=500)],
    k: Annotated[int, Query(ge=1, le=50)] = 10,
    mode: Literal["keyword", "semantic", "hybrid"] = "hybrid",
):
    return SEARCH_FUNCTIONS[mode](db, q, k)
