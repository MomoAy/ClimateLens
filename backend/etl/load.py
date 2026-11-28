from sqlalchemy.dialects.postgresql import insert

from database.models import Country, Indicator, Source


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
