import logging
import time

from core.db import SessionLocal
from etl import nasa, owid, wikipedia
from etl.load import (
    replace_chunks,
    upsert_countries,
    upsert_documents,
    upsert_indicators,
    upsert_observations,
    upsert_source,
)
from indexing.chunker import chunk_text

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
    return country_ids


def extract_and_transform_documents(country_codes):
    logger.info("[etl.wikipedia] Extracting %s", wikipedia.TITLES_PATH.name)
    responses = wikipedia.extract()

    documents_df = wikipedia.transform(responses, country_codes)
    documents_df["chunks"] = documents_df["content"].map(chunk_text)
    logger.info(
        "[etl.wikipedia] Transformed: %d documents (%d linked to a country), %d chunks",
        len(documents_df),
        documents_df["country_code"].notna().sum(),
        documents_df["chunks"].str.len().sum(),
    )
    return documents_df


def load_documents(session, documents_df, country_ids):
    source_id = upsert_source(session, wikipedia.SOURCE)
    logger.info("[etl.wikipedia] Source upserted (id=%d)", source_id)

    document_ids = upsert_documents(session, documents_df, source_id, country_ids)
    logger.info("[etl.wikipedia] %d documents upserted", len(document_ids))

    chunks_by_document_id = {
        document_ids[external_id]: chunks
        for external_id, chunks in zip(documents_df["external_id"], documents_df["chunks"])
    }
    count = replace_chunks(session, chunks_by_document_id)
    logger.info("[etl.wikipedia] %d chunks replaced", count)


def main():
    start = time.perf_counter()
    logger.info("ETL started")

    transformed = [
        (module, *extract_and_transform(module, path)) for module, path in PIPELINES
    ]
    country_codes = {
        name: code
        for _, countries_df, _ in transformed
        for code, name in zip(countries_df["code"], countries_df["name"])
    }
    documents_df = extract_and_transform_documents(country_codes)

    with SessionLocal() as session:
        try:
            country_ids = {}
            for module, countries_df, observations_df in transformed:
                country_ids |= load(session, module, countries_df, observations_df)
            load_documents(session, documents_df, country_ids)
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
