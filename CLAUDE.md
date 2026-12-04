# CLAUDE.md

Guide pour Claude Code sur le projet ClimateLens.

> **Règles permanentes**
>
> 1. Mettre ce fichier à jour à la fin de chaque tâche (nouveau module, nouvelle commande, nouvelle convention, piège rencontré). Mettre aussi à jour la section « État d'avancement ».
> 2. **Demander l'accord de l'utilisateur avant tout gros changement**, et attendre sa réponse : créer, supprimer ou renommer une branche ; commit, push, merge, rebase ou toute réécriture d'historique ; ouvrir une PR ; créer, supprimer ou déplacer des fichiers en dehors de la tâche demandée ; modifier la config (CI, Docker, `.env`, dépendances, outils) ; refactoriser au-delà de ce qui est demandé. En cas de doute, demander. Expliquer en une phrase ce qui va être fait et pourquoi.

## Le projet

ClimateLens : plateforme de visualisation de données climatiques ouvertes (projet d'équipe, cours de Recherche d'Information, RTU).

- **Backend** (cette partie) : Python, FastAPI, SQLAlchemy 2, PostgreSQL 16 + pgvector, Alembic.
- **Frontend** : Next.js, développé par Swetha. Il consomme l'API sur `http://localhost:8080` (Docker) depuis `http://localhost:3000`.
- L'utilisateur apprend en suivant des consignes pas à pas (souvent collées dans le chat, en français). Respecter les noms de fichiers, de fonctions et les choix imposés par ces consignes. Expliquer les choix en français.

## Arborescence du backend

```text
backend/
├── core/db.py          # engine (connect_timeout=5) + SessionLocal (lit le .env : DB_HOST, DB_PORT, POSTGRES_*)
├── database/models.py  # modèles SQLAlchemy : Source, Indicator, Country, Observation, Document, Chunk
├── migration/          # Alembic (alembic.ini dans backend/)
├── etl/
│   ├── owid.py, nasa.py   # chacun : SOURCE, INDICATORS, *_CSV_PATH, extract(), transform() -> (pays_df, observations_df)
│   ├── wikipedia.py       # SOURCE, extract() (API MediaWiki + cache data/raw/wikipedia/), transform(responses, {nom: code}) -> documents_df
│   ├── wikipedia_titles.txt  # corpus : un titre d'article par ligne ('#' = commentaire)
│   ├── load.py            # upsert_source/indicators/countries/observations, upsert_documents, replace_chunks
│   └── __main__.py        # orchestration : extract/transform de toutes les sources, puis load dans UNE session, un commit
├── indexing/chunker.py # chunk_text(text) -> list[str] : passages ≤ 200 mots, chevauchement 40 mots
├── search/
│   ├── keyword.py      # keyword_search(session, query, k) : websearch_to_tsquery + ts_rank_cd + ts_headline
│   └── README.md       # contrat Python pour le coéquipier 3 (évaluation)
├── api/
│   ├── main.py         # app FastAPI, CORS, /health, inclusion des routers
│   ├── deps.py         # get_db (session par requête, fermée dans un finally) + alias DbSession
│   ├── schemas.py      # modèles Pydantic = contrat JSON (codes, jamais d'id internes)
│   ├── routes/         # countries.py, indicators.py, series.py (/series et /map), search.py (/search)
│   └── README.md       # contrat de l'API pour le frontend (en anglais)
├── data/raw/           # CSV sources (ignorés par git et par l'image ; montés dans le conteneur via ./backend/data:/app/data)
├── Dockerfile          # python:3.13-slim, lance uvicorn sur 0.0.0.0:8000
├── .dockerignore       # .venv, __pycache__, .ruff_cache, notebooks, data/
├── ruff.toml           # src = ["."] : api, core, database, etl = code du projet pour le tri des imports
└── requirements.txt    # encodage ASCII, CRLF
```

## Modèle de données

- `observations` : clé primaire composite `(country_id, indicator_id, period)` ; `period` est une `date` toujours au 1er du mois (CHECK). Les années annuelles sont stockées en `YYYY-01-01`.
- Index `idx_observations_indicator_period (indicator_id, period)` : sert `/map`.
- `countries.kind` ∈ `country | region | world` ; le monde = `OWID_WRL`.
- `indicators.frequency` ∈ `annual | monthly`.
- `documents` : un article Wikipedia ; `external_id` = pageid (clé de l'upsert), `country_id` facultatif (titres « Climate of X » / « Climate change in X »).
- `chunks` : un passage, l'unité de recherche ; unique `(document_id, position)`, `ON DELETE CASCADE`. `tsv` = colonne générée `to_tsvector('english', text)` avec index GIN `idx_chunks_tsv` ; `embedding vector(384)` facultatif (bloc suivant). Migration `0a7bd4a5025a`, qui fait aussi `CREATE EXTENSION vector`.

## Commandes (toujours depuis `backend/`)

```powershell
.venv\Scripts\activate
docker compose up -d db               # depuis la racine ; Postgres exposé sur localhost:5433
alembic upgrade head
python -m etl                         # lance l'ETL complet (idempotent, upserts)
uvicorn api.main:app --reload --port 8000   # API en local -> http://localhost:8000/docs
ruff check . --fix                    # la CI lance ruff (règles par défaut de ruff 0.17) sur ./backend
```

Avec Docker (depuis la racine) :

```powershell
docker compose up -d --build db backend          # alembic upgrade head, puis API sur http://localhost:8080 (/health, /docs)
docker compose run --rm backend python -m etl    # ETL dans un conteneur jetable (remplace la command : pas de migration)
docker compose logs -f backend
```

Lancer depuis un autre dossier donne `No module named 'etl'` / `'api'`.

## Conventions

- **Logs** : `logging.getLogger(__name__)` dans les modules ; `logging.basicConfig` uniquement dans le point d'entrée (`if __name__ == "__main__"`).
- **Upserts** : `sqlalchemy.dialects.postgresql.insert(...).on_conflict_do_update(...)`, par paquets de 5 000 lignes pour les gros volumes (limite de 65 535 paramètres).
- **Fail fast** : lever une erreur claire plutôt qu'insérer des données fausses.
- **Commit de la transaction** : c'est l'appelant qui fait `session.commit()`, pas les fonctions de `load.py`.
- **Dépendances FastAPI** : `db: DbSession` (= `Annotated[Session, Depends(get_db)]`) et `Annotated[int | None, Query(ge=...)] = None`. Jamais `= Depends(...)` en valeur par défaut (règle ruff B008). `db` en premier paramètre.
- **API** : renvoyer des codes (`FRA`, `co2`), jamais des id ; l'API reçoit des années, convertir avec `date(year, 1, 1)` ; toujours `order_by(period)` pour les séries ; 404 si une entité demandée n'existe pas (une liste vide ≠ entité inconnue).
- **Config** : tout ce qui change entre environnements va dans le `.env` (et dans `.env.example` sans valeur secrète). Variables : `DB_HOST`, `DB_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `CORS_ORIGINS` (liste séparée par des virgules).
- **Git** : une branche par fonctionnalité (`feat/<nom>`), messages au format Conventional Commits (`feat(api): ...`), PR vers `main`. Ne jamais commiter `.env`. Le CLI `gh` n'est pas installé : donner le lien de création de PR GitHub.

## État d'avancement

- [x] Docker, CI (ruff + validation compose), schéma, modèles, migration Alembic
- [x] ETL OWID + NASA : extract, transform, load complet (`python -m etl` : 224 pays, 48 215 + 146 observations)
- [x] API : `/health`, `/countries`, `/indicators`, `/series`, `/map`, CORS, README du contrat (fusionnée dans `main`)
- [x] Dockerfile du backend : `docker compose up -d db backend` → migrations puis `/health` et `/docs` sur 8080, ETL via `docker compose run --rm backend python -m etl` (testé sur une base vide). Branche `feat/docker-backend`
- [x] Partie IR, mots-clés : corpus Wikipedia, passages, `keyword_search`, `/search?mode=keyword` (branche `feat/fulltext-search`)
- [ ] Partie IR, sémantique : embeddings (`chunks.embedding`), `semantic_search`, `hybrid_search`, modes `semantic` et `hybrid` de `/search`

## Pièges connus

- `ON CONFLICT` consomme une valeur de séquence même sans insertion : les id ne sont pas contigus, c'est normal.
- L'interpréteur Python garde l'ancien module en mémoire : relancer après chaque modification (ou `--reload` pour uvicorn).
- Le port de Postgres en local est 5433 (mappé par docker compose), pas 5432.
- Sans `connect_timeout`, psycopg attend indéfiniment une base injoignable sous Windows : `/health` bloquait au lieu de renvoyer 503.
- Ports de l'API : 8000 avec uvicorn en local, 8080 via Docker.
- Dans le réseau Docker, le backend joint Postgres sur `db:5432` : `docker-compose.yaml` force `DB_HOST: db` et `DB_PORT: 5432` par-dessus le `.env` (qui contient 5433, le port côté machine).
- Les CSV de `data/raw/` ne sont ni dans git ni dans l'image : chaque coéquipier doit les télécharger dans `backend/data/raw/` avant de lancer l'ETL.
- La commande de démarrage (`alembic upgrade head && uvicorn ...`) est écrite dans `docker-compose.yaml`, pas dans un script `.sh` : un script créé sous Windows a des fins de ligne CRLF, et Linux le refuse (`/bin/sh^M: bad interpreter`).
- `docker compose run --rm backend <cmd>` remplace la `command` du compose : sur une base neuve, lancer `docker compose up -d db backend` (qui migre) avant l'ETL.
- Git Bash convertit les chemins `/app` en `C:/Program Files/Git/app` : préfixer par `MSYS_NO_PATHCONV=1` pour `docker compose exec ... ls /app`, ou utiliser PowerShell.
- **Squash and merge** sur GitHub : les commits d'origine n'entrent pas dans `main`. Une branche créée depuis une branche squashée affichera encore ses anciens commits dans sa PR. Toujours créer la branche suivante depuis `main` à jour, après la fusion, et ne pas réutiliser une branche déjà fusionnée.
- Alembic autogenerate oublie `CREATE EXTENSION vector` et écrit `pgvector.sqlalchemy.vector.VECTOR(...)` sans l'importer : toujours relire et corriger la migration.
- Ne jamais envoyer `tsv` dans un insert (colonne calculée par PostgreSQL). Même configuration `english` partout : colonne générée et `websearch_to_tsquery`.
- L'API Wikipedia renvoie des 429 par rafales (~45 s d'attente toutes les ~15 requêtes) : `fetch_page` réessaie en respectant `Retry-After`. Le premier téléchargement est lent, ensuite tout vient du cache `data/raw/wikipedia/`.
- Beaucoup de « Climate of X » redirigent vers « Geography of X » : le pays est déduit du titre demandé (`query.redirects[].from`) autant que du titre final.
- `EXPLAIN` : pour un mot fréquent (« drought », 9 % des passages), le planificateur préfère un `Seq Scan` sur une petite table ; pour un mot rare (« permafrost ») il fait un `Bitmap Index Scan on idx_chunks_tsv`. `SET enable_seqscan = off` pour forcer l'index et comparer.
- Les données `temperature_anomaly` n'existent que pour `OWID_WRL` (kind `world`) : `/map` sur cet indicateur renvoie `values: []`.
