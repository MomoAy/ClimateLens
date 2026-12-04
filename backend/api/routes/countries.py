from typing import Literal

from fastapi import APIRouter
from sqlalchemy import select

from api.deps import DbSession
from api.schemas import CountryOut
from database.models import Country

router = APIRouter(tags=["countries"])


@router.get("/countries", response_model=list[CountryOut])
def list_countries(
    db: DbSession,
    kind: Literal["country", "region", "world"] | None = None,
):
    stmt = select(Country).order_by(Country.name)
    if kind is not None:
        stmt = stmt.where(Country.kind == kind)
    return db.execute(stmt).scalars().all()
