import numpy as np
from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import Country, Indicator, Observation


def load_series(session: Session, country_code: str, indicator_code: str):
    """Return (years, values, unit) for an annual series, sorted by year."""
    indicator = session.execute(
        select(Indicator).where(Indicator.code == indicator_code)
    ).scalar_one_or_none()
    if indicator is None:
        raise ValueError(f"Indicator '{indicator_code}' not found, run `python -m etl`")
    if indicator.frequency != "annual":
        raise ValueError(f"Indicator '{indicator_code}' is not annual")

    stmt = (
        select(Observation.period, Observation.value)
        .join(Country, Observation.country_id == Country.id)
        .where(Country.code == country_code, Observation.indicator_id == indicator.id)
        .order_by(Observation.period)
    )
    rows = session.execute(stmt).all()
    if not rows:
        raise ValueError(f"No data for {country_code} / {indicator_code}")

    years = np.array([row.period.year for row in rows])
    values = np.array([row.value for row in rows], dtype=np.float32)

    # The LSTM windows assume one value per year, with no gap.
    if not np.all(np.diff(years) == 1):
        raise ValueError(f"Series {country_code} / {indicator_code} has missing years")

    return years, values, indicator.unit
