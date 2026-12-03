import datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from api.deps import DbSession
from api.schemas import MapOut, SeriesOut
from database.models import Country, Indicator, Observation

router = APIRouter(tags=["series"])

MIN_YEAR = 1750
MAX_YEAR = 2100


def get_indicator_or_404(db, code):
    indicator = db.execute(
        select(Indicator).where(Indicator.code == code)
    ).scalar_one_or_none()
    if indicator is None:
        raise HTTPException(status_code=404, detail=f"Indicator '{code}' not found")
    return indicator


def get_country_or_404(db, code):
    country = db.execute(
        select(Country).where(Country.code == code)
    ).scalar_one_or_none()
    if country is None:
        raise HTTPException(status_code=404, detail=f"Country '{code}' not found")
    return country


@router.get("/series", response_model=SeriesOut)
def get_series(
    db: DbSession,
    country: str,
    indicator: str,
    start: Annotated[int | None, Query(ge=MIN_YEAR, le=MAX_YEAR)] = None,
    end: Annotated[int | None, Query(ge=MIN_YEAR, le=MAX_YEAR)] = None,
):
    if start is not None and end is not None and start > end:
        raise HTTPException(status_code=422, detail="'start' must be <= 'end'")

    country_row = get_country_or_404(db, country)
    indicator_row = get_indicator_or_404(db, indicator)

    stmt = (
        select(Observation.period, Observation.value)
        .join(Country, Observation.country_id == Country.id)
        .join(Indicator, Observation.indicator_id == Indicator.id)
        .where(Country.code == country, Indicator.code == indicator)
        .order_by(Observation.period)
    )
    if start is not None:
        stmt = stmt.where(Observation.period >= datetime.date(start, 1, 1))
    if end is not None:
        stmt = stmt.where(Observation.period <= datetime.date(end, 12, 31))

    return SeriesOut(
        country=country_row.code,
        indicator=indicator_row.code,
        unit=indicator_row.unit,
        points=db.execute(stmt).all(),
    )


@router.get("/map", response_model=MapOut)
def get_map(
    db: DbSession,
    indicator: str,
    year: Annotated[int, Query(ge=MIN_YEAR, le=MAX_YEAR)],
):
    indicator_row = get_indicator_or_404(db, indicator)

    stmt = (
        select(Country.code.label("country"), Observation.value)
        .join(Country, Observation.country_id == Country.id)
        .join(Indicator, Observation.indicator_id == Indicator.id)
        .where(
            Indicator.code == indicator,
            Observation.period == datetime.date(year, 1, 1),
            Country.kind == "country",
        )
        .order_by(Country.code)
    )

    return MapOut(
        indicator=indicator_row.code,
        year=year,
        unit=indicator_row.unit,
        values=db.execute(stmt).all(),
    )
