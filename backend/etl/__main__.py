import logging
import time

from core.db import SessionLocal
from etl import nasa, owid
from etl.load import (
    upsert_countries,
    upsert_indicators,
    upsert_observations,
    upsert_source,
)

logger = logging.getLogger("etl")

PIPELINES = [
    (owid, owid.OWID_CSV_PATH),
    (nasa, nasa.NASA_CSV_PATH),
]


def extract_and_transform(module, path):
    logger.info("[%s] Extracting %s", module.__name__, path)
    raw_df = module.extract(path)
    logger.info("[%s] Extracted %d raw rows", module.__name__, len(raw_df))

    countries_df, observations_df = module.transform(raw_df)
    logger.info(
        "[%s] Transformed: %d countries, %d observations",
        module.__name__,
        len(countries_df),
        len(observations_df),
    )
    return countries_df, observations_df


def load(session, module, countries_df, observations_df):
    source_id = upsert_source(session, module.SOURCE)
    logger.info("[%s] Source upserted (id=%d)", module.__name__, source_id)

    indicator_ids = upsert_indicators(session, module.INDICATORS, source_id)
    logger.info("[%s] %d indicators upserted", module.__name__, len(indicator_ids))

    country_ids = upsert_countries(session, countries_df)
    logger.info("[%s] %d countries upserted", module.__name__, len(country_ids))

    count = upsert_observations(session, observations_df, country_ids, indicator_ids)
    logger.info("[%s] %d observations upserted", module.__name__, count)


def main():
    start = time.perf_counter()
    logger.info("ETL started")

    transformed = [
        (module, *extract_and_transform(module, path)) for module, path in PIPELINES
    ]

    with SessionLocal() as session:
        try:
            for module, countries_df, observations_df in transformed:
                load(session, module, countries_df, observations_df)
            session.commit()
        except Exception:
            session.rollback()
            logger.exception("Load failed, transaction rolled back")
            raise

    logger.info("ETL finished in %.1fs", time.perf_counter() - start)


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s - %(message)s",
    )
    main()
