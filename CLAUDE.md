# CLAUDE.md

Guide pour Claude Code sur le projet ClimateLens.

> **Règle permanente** : mettre ce fichier à jour à la fin de chaque tâche (nouveau module, nouvelle commande, nouvelle convention, piège rencontré). Mettre aussi à jour la section « État d'avancement ».

## Le projet

ClimateLens : plateforme de visualisation de données climatiques ouvertes (projet d'équipe, cours de Recherche d'Information, RTU).
- **Backend** (cette partie) : Python, FastAPI, SQLAlchemy 2, PostgreSQL 16 + pgvector, Alembic.
- **Frontend** : Next.js, développé par Swetha. Il consomme l'API sur `http://localhost:8080` (Docker) depuis `http://localhost:3000`.
- L'utilisateur apprend en suivant des consignes pas à pas (souvent collées dans le chat, en français). Respecter les noms de fichiers, de fonctions et les choix imposés par ces consignes. Expliquer les choix en français.

## Arborescence du backend

```
backend/
├── core/db.py          # engine (connect_timeout=5) + SessionLocal (lit le .env : DB_HOST, DB_PORT, POSTGRES_*)
├── database/models.py  # modèles SQLAlchemy : Source, Indicator, Country, Observation
├── migration/          # Alembic (alembic.ini dans backend/)
├── etl/
│   ├── owid.py, nasa.py   # chacun : SOURCE, INDICATORS, *_CSV_PATH, extract(), transform() -> (pays_df, observations_df)
│   ├── load.py            # upsert_source, upsert_indicators, upsert_countries, upsert_observations
│   └── __main__.py        # orchestration : extract/transform de toutes les sources, puis load dans UNE session, un commit
├── api/
│   ├── main.py         # app FastAPI, CORS, /health, inclusion des routers
│   ├── deps.py         # get_db (session par requête, fermée dans un finally) + alias DbSession
│   ├── schemas.py      # modèles Pydantic = contrat JSON (codes, jamais d'id internes)
│   ├── routes/         # countries.py, indicators.py, series.py (/series et /map)
│   └── README.md       # contrat de l'API pour le frontend (en anglais)
├── data/raw/           # CSV sources (ignorés par git)
├── ruff.toml           # src = ["."] : api, core, database, etl = code du projet pour le tri des imports
└── requirements.txt    # encodage ASCII, CRLF
```

## Modèle de données

- `observations` : clé primaire composite `(country_id, indicator_id, period)` ; `period` est une `date` toujours au 1er du mois (CHECK). Les années annuelles sont stockées en `YYYY-01-01`.
- Index `idx_observations_indicator_period (indicator_id, period)` : sert `/map`.
- `countries.kind` ∈ `country | region | world` ; le monde = `OWID_WRL`.
- `indicators.frequency` ∈ `annual | monthly`.

## Commandes (toujours depuis `backend/`)

```powershell
.venv\Scripts\activate
docker compose up -d db               # depuis la racine ; Postgres exposé sur localhost:5433
alembic upgrade head
python -m etl                         # lance l'ETL complet (idempotent, upserts)
uvicorn api.main:app --reload --port 8000   # API en local -> http://localhost:8000/docs
ruff check . --fix                    # la CI lance ruff (règles par défaut de ruff 0.17) sur ./backend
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
- [x] API : `/health`, `/countries`, `/indicators`, `/series`, `/map`, CORS, README du contrat (branche `feat/api`)
- [ ] Dockerfile du backend (vide pour l'instant)
- [ ] Partie IR : documents, recherche plein texte, `/search` (priorité)

## Pièges connus

- `ON CONFLICT` consomme une valeur de séquence même sans insertion : les id ne sont pas contigus, c'est normal.
- L'interpréteur Python garde l'ancien module en mémoire : relancer après chaque modification (ou `--reload` pour uvicorn).
- Le port de Postgres en local est 5433 (mappé par docker compose), pas 5432.
- Sans `connect_timeout`, psycopg attend indéfiniment une base injoignable sous Windows : `/health` bloquait au lieu de renvoyer 503.
- Ports de l'API : 8000 avec uvicorn en local, 8080 via Docker (le Dockerfile du backend est encore vide).
- Les données `temperature_anomaly` n'existent que pour `OWID_WRL` (kind `world`) : `/map` sur cet indicateur renvoie `values: []`.
