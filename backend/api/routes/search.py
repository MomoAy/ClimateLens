from typing import Annotated, Literal

from fastapi import APIRouter, Query

from api.deps import DbSession
from api.schemas import SearchResult
from search.keyword import keyword_search

router = APIRouter(tags=["search"])


@router.get("/search", response_model=list[SearchResult])
def search(
    db: DbSession,
    q: Annotated[str, Query(min_length=1, max_length=500)],
    k: Annotated[int, Query(ge=1, le=50)] = 10,
    mode: Literal["keyword"] = "keyword",
):
    return keyword_search(db, q, k)
