import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from api.deps import DbSession
from api.routes import countries, forecast, indicators, search, series
from indexing.embed import get_model

load_dotenv()

logger = logging.getLogger(__name__)

CORS_ORIGINS = [
    origin.strip() for origin in os.environ["CORS_ORIGINS"].split(",") if origin.strip()
]



@asynccontextmanager
async def lifespan(app):
    # Load the embedding model before serving: otherwise the first semantic
    # search waits for it and can time out behind the frontend proxy.
    get_model()
    yield


app = FastAPI(title="ClimateLens API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(countries.router)
app.include_router(indicators.router)
app.include_router(series.router)
app.include_router(search.router)
app.include_router(forecast.router)


@app.get("/health", tags=["health"])
def health(db: DbSession):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.error("Health check failed: %s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok"}
