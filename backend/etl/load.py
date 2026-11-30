import logging

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert

from database.models import Country, Indicator, Observation, Source

logger = logging.getLogger(__name__)

BATCH_SIZE = 5000


def upsert_source(session, source):
    stmt = insert(Source).values(**source)
    stmt = stmt.on_conflict_do_update(
        index_elements=[Source.name],
        set_={
            "url": stmt.excluded.url,
            "license": stmt.excluded.license,
        },
    ).returning(Source.id)
    return session.execute(stmt).scalar_one()


def upsert_indicators(session, indicators, source_id):
    if not indicators:
        return {}

    rows = [{**indicator, "source_id": source_id} for indicator in indicators]
    stmt = insert(Indicator).values(rows)
    stmt = stmt.on_conflict_do_update(
        index_elements=[Indicator.code],
        set_={
            "name": stmt.excluded.name,
            "unit": stmt.excluded.unit,
            "frequency": stmt.excluded.frequency,
            "description": stmt.excluded.description,
            "source_id": stmt.excluded.source_id,
        },
    ).returning(Indicator.code, Indicator.id)
    return {code: indicator_id for code, indicator_id in session.execute(stmt)}


def upsert_countries(session, countries_df):
    if countries_df.empty:
        return {}

    rows = countries_df.to_dict(orient="records")
    stmt = insert(Country).values(rows)
    stmt = stmt.on_conflict_do_update(
        index_elements=[Country.code],
        set_={
            "name": stmt.excluded.name,
            "kind": stmt.excluded.kind,
        },
    ).returning(Country.code, Country.id)
    return {code: country_id for code, country_id in session.execute(stmt)}


def upsert_observations(session, observations_df, country_ids, indicator_ids):
    if observations_df.empty:
        return 0

    df = observations_df.copy()
    df["country_id"] = df["country_code"].map(country_ids)
    df["indicator_id"] = df["indicator_code"].map(indicator_ids)

    missing_countries = df.loc[df["country_id"].isna(), "country_code"].unique()
    missing_indicators = df.loc[df["indicator_id"].isna(), "indicator_code"].unique()
    if len(missing_countries) or len(missing_indicators):
        logger.error(
            "Unmapped codes: countries=%s, indicators=%s",
            list(missing_countries),
            list(missing_indicators),
        )
        raise ValueError(
            f"Unknown codes: countries={sorted(missing_countries)}, "
            f"indicators={sorted(missing_indicators)}"
        )

    df = df.astype({"country_id": int, "indicator_id": int})
    rows = df[["country_id", "indicator_id", "period", "value"]].to_dict(orient="records")

    for i in range(0, len(rows), BATCH_SIZE):
        stmt = insert(Observation).values(rows[i:i + BATCH_SIZE])
        stmt = stmt.on_conflict_do_update(
            index_elements=[
                Observation.country_id,
                Observation.indicator_id,
                Observation.period,
            ],
            set_={
                "value": stmt.excluded.value,
                "loaded_at": func.now(),
            },
        )
        session.execute(stmt)
        logger.debug(
            "Observations batch %d-%d / %d upserted",
            i,
            min(i + BATCH_SIZE, len(rows)),
            len(rows),
        )

    return len(rows)
