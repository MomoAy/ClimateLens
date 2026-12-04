# ClimateLens API

Read-only JSON API serving the climate data loaded by the ETL.

- **Base URL (Docker):** `http://localhost:8080`
- **Interactive docs:** `http://localhost:8080/docs` (Swagger UI), contract: `http://localhost:8080/openapi.json`
- **CORS:** `http://localhost:3000` is allowed by default (`CORS_ORIGINS` in `.env`, comma-separated).

## Run it

With Docker, from the repository root:

```bash
docker compose up -d db backend
```

Locally (served on port **8000**, not 8080), from `backend/`:

```bash
uvicorn api.main:app --reload --port 8000
```

## Conventions

- Countries and indicators are identified by **codes** (`FRA`, `OWID_WRL`, `co2`), never by internal ids.
- Years are passed as integers (`2020`); dates are returned as ISO strings (`"2020-01-01"`).
- Errors use the FastAPI format: `{"detail": "..."}`. `404` = unknown country or indicator, `422` = invalid parameter.

## Endpoints

### `GET /health`

Checks that the API can reach the database. Returns `503` if it cannot.

```json
{"status": "ok"}
```

### `GET /countries`

| Param | Required | Description |
|---|---|---|
| `kind` | no | `country`, `region` or `world` |

Sorted by name.

```http
GET /countries?kind=country
```
```json
[
  {"code": "AFG", "name": "Afghanistan", "kind": "country", "continent": null},
  {"code": "ALB", "name": "Albania", "kind": "country", "continent": null}
]
```

### `GET /indicators`

```json
[
  {
    "code": "co2",
    "name": "Annual CO2 emissions",
    "unit": "million tonnes (Mt)",
    "frequency": "annual",
    "description": "Annual total emissions of carbon dioxide (CO2), excluding land-use change. Source: Global Carbon Budget.",
    "source": "Our World in Data - CO2 and Greenhouse Gas Emissions"
  }
]
```

Available indicators: `co2`, `co2_per_capita` (per country), `temperature_anomaly` (world only, `OWID_WRL`).

### `GET /series`

Time series of one indicator for one country, sorted by period.

| Param | Required | Description |
|---|---|---|
| `country` | yes | country code, e.g. `FRA` |
| `indicator` | yes | indicator code, e.g. `co2` |
| `start` | no | first year, inclusive (1750-2100) |
| `end` | no | last year, inclusive (1750-2100) |

```http
GET /series?country=FRA&indicator=co2&start=2018&end=2020
```
```json
{
  "country": "FRA",
  "indicator": "co2",
  "unit": "million tonnes (Mt)",
  "points": [
    {"period": "2018-01-01", "value": 322.979},
    {"period": "2019-01-01", "value": 316.384},
    {"period": "2020-01-01", "value": 281.49}
  ]
}
```

A known country with no data on the period returns `"points": []`; an unknown country or indicator returns `404`.

### `GET /map`

One indicator, one year, all countries (aggregates such as `OWID_WRL` are excluded). Sorted by country code.

| Param | Required | Description |
|---|---|---|
| `indicator` | yes | indicator code, e.g. `co2` |
| `year` | yes | year (1750-2100) |

```http
GET /map?indicator=co2&year=2020
```
```json
{
  "indicator": "co2",
  "year": 2020,
  "unit": "million tonnes (Mt)",
  "values": [
    {"country": "ABW", "value": 0.824},
    {"country": "AFG", "value": 8.235},
    {"country": "AGO", "value": 17.708}
  ]
}
```

### `GET /search`

Full-text search over passages (~200 words each) of the Wikipedia corpus, best matches first.

| Param | Required | Description |
|---|---|---|
| `q` | yes | search query (1-500 characters) |
| `k` | no | number of results, 1-50 (default 10) |
| `mode` | no | `keyword` only for now (default). `semantic` and `hybrid` will come later, with the same response format. |

`q` understands web search syntax: `"sea level rise"` (exact phrase), `-ocean` (exclude a word), `drought or flood`.
English stemming is applied: `droughts` finds `drought`.

```http
GET /search?q=drought&k=2
```
```json
[
  {
    "chunk_id": 1234,
    "document_title": "Drought",
    "url": "https://en.wikipedia.org/wiki/Drought",
    "text": "A drought is a period of drier-than-normal conditions ...",
    "headline": "A <mark>drought</mark> is a period of drier-than-normal conditions ...",
    "score": 0.8
  }
]
```

- `text` is the full passage, `headline` a short excerpt with the matched words wrapped in `<mark>...</mark>`.
- `headline` is built from Wikipedia text: escape it before rendering it as HTML, then turn the escaped `&lt;mark&gt;` / `&lt;/mark&gt;` back into tags.
- No match returns `[]`. Texts come from Wikipedia (CC BY-SA 4.0): show the `url` as the source.
