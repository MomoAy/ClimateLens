from fastapi import APIRouter
from sqlalchemy import select

from api.deps import DbSession
from api.schemas import IndicatorOut
from database.models import Indicator, Source

router = APIRouter(tags=["indicators"])


@router.get("/indicators", response_model=list[IndicatorOut])
def list_indicators(db: DbSession):
    stmt = (
        select(
            Indicator.code,
            Indicator.name,
            Indicator.unit,
            Indicator.frequency,
            Indicator.description,
            Source.name.label("source"),
        )
        .join(Source, Indicator.source_id == Source.id)
        .order_by(Indicator.code)
    )
    return db.execute(stmt).all()
