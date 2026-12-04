# Search module

Python entry points for the evaluation. They query the database directly (no HTTP).

## Corpus

- English Wikipedia articles (CC BY-SA 4.0), listed in [`etl/wikipedia_titles.txt`](../etl/wikipedia_titles.txt): general climate topics, plus "Climate of X" / "Climate change in X" for 45 countries.
- Each article (`documents` table) is split into passages of at most ~200 words with a 40-word overlap (`chunks` table). **The search unit is the passage.**
- Loaded by `python -m etl` (run from `backend/`).

List the loaded documents:

```python
from sqlalchemy import select

from core.db import SessionLocal
from database.models import Document

with SessionLocal() as session:
    for doc_id, title, url in session.execute(
        select(Document.id, Document.title, Document.url).order_by(Document.title)
    ):
        print(doc_id, title, url)
```

## `keyword_search(session, query, k=10)`

```python
from core.db import SessionLocal
from search.keyword import keyword_search

with SessionLocal() as session:
    results = keyword_search(session, "drought", k=10)
```

- PostgreSQL full-text search (`english` configuration: stemming and stop words), ranked with `ts_rank_cd`.
- `query` accepts web search syntax: `"sea level rise"`, `-ocean`, `drought or flood`.
- Returns a list of at most `k` dicts, best first:

| Key | Type | Description |
|---|---|---|
| `chunk_id` | int | passage id: use it to judge relevance |
| `document_title` | str | title of the Wikipedia article |
| `url` | str | article URL |
| `text` | str | full passage |
| `headline` | str | excerpt, matched words in `<mark>...</mark>` |
| `score` | float | relevance score (only comparable within one query) |

`semantic_search` and `hybrid_search` will have the same signature and the same output.
