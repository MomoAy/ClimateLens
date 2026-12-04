# CLAUDE.md

Guide pour Claude Code sur le projet ClimateLens.

> **Règles permanentes**
>
> 1. Mettre ce fichier à jour à la fin de chaque tâche (nouveau module, nouvelle commande, nouvelle convention, piège rencontré). Mettre aussi à jour la section « État d'avancement ».
> 2. **Demander l'accord de l'utilisateur avant tout gros changement**, et attendre sa réponse : créer, supprimer ou renommer une branche ; commit, push, merge, rebase ou toute réécriture d'historique ; ouvrir une PR ; créer, supprimer ou déplacer des fichiers en dehors de la tâche demandée ; modifier la config (CI, Docker, `.env`, dépendances, outils) ; refactoriser au-delà de ce qui est demandé. En cas de doute, demander. Expliquer en une phrase ce qui va être fait et pourquoi.

## Le projet

ClimateLens : plateforme de visualisation de données climatiques ouvertes (projet d'équipe, cours de Recherche d'Information, RTU).

- **Backend** (cette partie) : Python, FastAPI, SQLAlchemy 2, PostgreSQL 16 + pgvector, Alembic.
- **Frontend** : Next.js 16 + Tailwind (style emerald), développé par Swetha, branché sur l'API (branche `feat/frontend-api`). Le navigateur n'appelle que des chemins relatifs `/api/...`, que `next.config.ts` réécrit vers `BACKEND_URL` (défaut `http://localhost:8000`) : pas de CORS, pas d'URL du backend dans le code.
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
├── indexing/
│   ├── chunker.py      # chunk_text(text) -> list[str] : passages ≤ 200 mots, chevauchement 40 mots
│   ├── embed.py        # get_model() (singleton all-MiniLM-L6-v2), encode(), embed_missing_batch() (lots de 64)
│   └── __main__.py     # python -m indexing : embeddings des chunks où embedding IS NULL, commit par lot
├── search/
│   ├── keyword.py      # keyword_search(session, query, k) : websearch_to_tsquery + ts_rank_cd + ts_headline
│   ├── semantic.py     # semantic_search : embedding <=> vecteur requête (HNSW), score = 1 - distance
│   ├── hybrid.py       # hybrid_search : RRF des 50 premiers keyword + 50 premiers semantic, k_rrf = 60
│   └── README.md       # contrat Python pour le coéquipier 3 (évaluation)
├── evaluation/         # queries.json (15 requêtes validées + documents pertinents), metrics.py (P@k, AP@k), __main__.py -> results.md
├── ml/                 # prévision (python -m ml) ; a besoin de torch (CPU)
│   ├── data.py         # load_series(session, pays, indicateur) -> (years, values, unit), vérifie qu'il ne manque aucune année
│   ├── baselines.py    # persistance (valeur de l'an dernier), régression linéaire sur l'année (np.polyfit)
│   ├── lstm.py         # Scaler, LSTMForecaster (1 couche, hidden 32), make_windows (10 ans), train_lstm, predict_one_step, forecast_recursive
│   ├── storage.py      # forecast_path() -> data/forecasts/<indicateur>_<pays>.json (sans torch : importé par l'API)
│   ├── __main__.py     # split train <= 2010 / test 2011-2025, tableau MAE/RMSE, réentraînement complet, prévision 2026-2035
│   └── results.md      # tableau MAE / RMSE généré par python -m ml
├── api/
│   ├── main.py         # app FastAPI, CORS, /health, inclusion des routers
│   ├── deps.py         # get_db (session par requête, fermée dans un finally) + alias DbSession
│   ├── schemas.py      # modèles Pydantic = contrat JSON (codes, jamais d'id internes)
│   ├── routes/         # countries.py, indicators.py, series.py (/series et /map), search.py (/search), forecast.py (/forecast)
│   └── README.md       # contrat de l'API pour le frontend (en anglais)
├── data/raw/           # CSV sources (ignorés par git et par l'image ; montés dans le conteneur via ./backend/data:/app/data)
├── data/forecasts/     # JSON écrits par python -m ml, lus par /forecast (même montage Docker)
├── Dockerfile          # python:3.13-slim ; télécharge all-MiniLM-L6-v2 au build, HF_HUB_OFFLINE=1 ; lance uvicorn sur 0.0.0.0:8000
├── .dockerignore       # .venv, __pycache__, .ruff_cache, notebooks, data/
├── ruff.toml           # src = ["."] : api, core, database, etl = code du projet pour le tri des imports
└── requirements.txt    # encodage ASCII, CRLF
```

## Arborescence du frontend

```text
frontend/
├── next.config.ts      # rewrite /api/:path* -> ${BACKEND_URL}/:path* (figé au build)
├── Dockerfile          # node:22-alpine multi-stage : npm ci, npm run build (ARG/ENV BACKEND_URL), next start :3000
└── app/
    ├── lib/api.ts      # types du contrat JSON, fetchApi(path), hook useApi(path) -> data, error, loading, latest
    ├── components/     # DocumentSearch (/search), ClimateChart (/series), CountryRanking (/map : carte + classement),
    │                   # ChoroplethMap (Leaflet, chargé sans SSR), mapScale.ts (couleurs par quantile, légende),
    │                   # CountryComparison et CSVExport (/series), Pickers (pays + indicateur), Status (chargement/vide/erreur)
    └── search, charts, map, compare, forecast, export/page.tsx
```

## Modèle de données

- `observations` : clé primaire composite `(country_id, indicator_id, period)` ; `period` est une `date` toujours au 1er du mois (CHECK). Les années annuelles sont stockées en `YYYY-01-01`.
- Index `idx_observations_indicator_period (indicator_id, period)` : sert `/map`.
- `countries.kind` ∈ `country | region | world` ; le monde = `OWID_WRL`.
- `indicators.frequency` ∈ `annual | monthly`.
- `documents` : un article Wikipedia ; `external_id` = pageid (clé de l'upsert), `country_id` facultatif (titres « Climate of X » / « Climate change in X »).
- `chunks` : un passage, l'unité de recherche ; unique `(document_id, position)`, `ON DELETE CASCADE`. `tsv` = colonne générée `to_tsvector('english', text)` avec index GIN `idx_chunks_tsv` ; `embedding vector(384)` (all-MiniLM-L6-v2, normalisé) avec index HNSW `idx_chunks_embedding_hnsw` (`vector_cosine_ops`, migration `e66164b514e5`). Migration `0a7bd4a5025a` : tables + `CREATE EXTENSION vector`.
- Les trois fonctions de recherche ont la même signature `(session, query, k=10)` et la même sortie : liste de dicts `chunk_id, document_title, url, text, headline, score`.

## Commandes (toujours depuis `backend/`)

```powershell
.venv\Scripts\activate
docker compose up -d db               # depuis la racine ; Postgres exposé sur localhost:5433
alembic upgrade head
python -m etl                         # lance l'ETL complet (idempotent, upserts)
python -m indexing                    # calcule les embeddings manquants (à relancer après chaque ETL)
python -m evaluation                  # P@5, P@10, MAP@10 des 3 modes -> evaluation/results.md
python -m ml                          # LSTM + baselines sur temperature_anomaly / OWID_WRL -> ml/results.md + data/forecasts/*.json
uvicorn api.main:app --reload --port 8000   # API en local -> http://localhost:8000/docs
ruff check . --fix                    # la CI lance ruff (règles par défaut de ruff 0.17) sur ./backend
```

Avec Docker (depuis la racine) :

```powershell
docker compose up -d --build                     # db + backend (migrations, API :8080) + frontend (:3000)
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
- [x] Évaluation IR : `python -m evaluation` → `evaluation/results.md` (MAP@10 : keyword 0,497, semantic 0,648, hybrid 0,617), branche `feat/fulltext-search`
- [x] Frontend branché sur l'API : Search (3 modes), Charts, Map (classement trié), Compare, Forecast, Export ; Docker front + back testé avec `docker compose up -d --build`, cartes de l'accueil entièrement cliquables (branche `feat/frontend-api`, poussée)
- [x] Partie ML : `python -m ml` (persistance, régression linéaire, LSTM PyTorch), `ml/results.md`, prévision 2026-2035 en JSON, `GET /forecast`
- [x] Partie IR, sémantique et hybride : `python -m indexing`, `semantic_search`, `hybrid_search`, `/search?mode=keyword|semantic|hybrid` (hybrid par défaut). (branche `feat/fulltext-search`)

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
- L'API n'importe jamais torch (`api/routes/forecast.py` n'importe que `ml.storage`) : `/forecast` ne fait que lire le JSON, écrit par `python -m ml` (lancé en local dans le `.venv`). Dans Docker, le JSON arrive par le montage `./backend/data` ; l'image doit être reconstruite (`docker compose up -d --build backend`) pour connaître la route.
- Résultats (test 2011-2025) : persistance MAE 0,101, LSTM 0,302, linéaire 0,450 °C. Le LSTM bat la droite mais pas la persistance : les années de test (jusqu'à 1,2 °C) sortent de la plage vue à l'entraînement (≤ 0,7 °C en 2010), et un LSTM extrapole mal au-delà (tanh sature). Piste : prédire la variation d'une année sur l'autre plutôt que la valeur.
- Prévision LSTM récursive : chaque valeur prédite redevient une entrée, donc l'erreur s'accumule et la courbe tend à s'aplatir. La présenter comme un exercice, pas comme une projection climatique.
- L'ETL supprime puis réinsère les passages : leurs embeddings repartent à NULL. Toujours relancer `python -m indexing` après `python -m etl`.
- torch s'installe depuis l'index CPU de PyTorch : `requirements.txt` commence par `--extra-index-url https://download.pytorch.org/whl/cpu`, sinon `pip install -r` ne trouve pas `torch==...+cpu`.
- Le modèle d'embeddings est téléchargé depuis Hugging Face au premier appel (~90 Mo), puis mis en cache.
- Évaluation : chaque mode est appelé avec 50 passages, puis dédoublonné par document (premier passage gardé) et coupé à 10 documents, sinon les doublons laissent moins de 10 documents à juger.
- `websearch_to_tsquery` fait un ET entre les mots : une paraphrase longue (« frozen ground thawing in Siberia ») ne renvoie presque rien en mode keyword.
- Front : le `headline` de `/search` contient des `<mark>` ; on le découpe avec `split(/<mark>([\s\S]*?)<\/mark>/)` (index impairs = mots surlignés) et React échappe le reste. Jamais de `dangerouslySetInnerHTML`.
- Front en Docker : les rewrites de Next sont figés au build. `BACKEND_URL` est un argument de build (`http://backend:8000`, le nom du service dans le réseau Docker), pas une variable d'exécution.
- Juste après `docker compose up`, le backend migre puis charge le modèle avant d'écouter : pendant ces quelques secondes, chaque `/api/...` du front renvoie 500 (`connect ECONNREFUSED ...:8000` dans les logs du frontend). Attendre `Application startup complete` dans `docker compose logs backend`. Pour un script d'attente, tester le code HTTP (`curl -s -o /dev/null -w '%{http_code}'` = 200) : `curl -s` renvoie 0 même sur une 500.
- Le modèle d'embeddings est chargé au démarrage de l'API (lifespan) avec un verrou. Sinon, la première recherche sémantique dépassait le délai du proxy de Next (~30 s, `socket hang up`), et deux requêtes simultanées le chargeaient deux fois.
- Transitions sans clignotement : pendant un nouveau chargement, afficher `data ?? latest` (la réponse précédente, atténuée) plutôt que `<Loading />`, et animer les largeurs (`transition-[width]`). Hauteur animée en CSS : `grid-rows-[0fr]` -> `grid-rows-[1fr]` avec un enfant `overflow-hidden`.
- Carte (page Map) : `frontend/public/countries.geo.json` = Natural Earth 1:110m (domaine public), réduit à `{code, name}` (163 Ko, Antarctique retiré), servi par Next : aucun appel externe. Codes ISO3 tirés de `ADM0_A3` (pas `ISO_A3`, qui vaut -99 pour la France et la Norvège). Pas de fond de carte (tuiles) : marche hors ligne. Couleurs par quantile (1/8 des pays par couleur) : en linéaire, la Chine écrase tout le reste.
- Leaflet lit `window` dès l'import : `ChoroplethMap` est chargé avec `dynamic(..., { ssr: false })`, et tout ce qui sert aussi au serveur (échelle, formats) est dans `mapScale.ts`, sans import de Leaflet.
- Le `.gitignore` racine est partagé avec le frontend : le compléter, ne jamais le remplacer. Le commit frontend `1b76275` avait effacé `.venv/`, `__pycache__/`, `backend/data/raw/*` et `suivi/`. `!.env.example` est nécessaire, car `.env.*` l'ignorerait.
- Les données `temperature_anomaly` n'existent que pour `OWID_WRL` (kind `world`) : `/map` sur cet indicateur renvoie `values: []`.
