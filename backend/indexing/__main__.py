import logging
import time

from sqlalchemy import func, select

from core.db import SessionLocal
from database.models import Chunk
from indexing.embed import embed_missing_batch

logger = logging.getLogger("indexing")


def main():
    start = time.perf_counter()
    with SessionLocal() as session:
        missing = session.execute(
            select(func.count()).where(Chunk.embedding.is_(None))
        ).scalar_one()
        logger.info("%d chunks without embedding", missing)

        done = 0
        # Commit after each batch: an interrupted run keeps its progress,
        # and a re-run only embeds what is still NULL.
        while count := embed_missing_batch(session):
            session.commit()
            done += count
            logger.info("Embedded %d / %d chunks", done, missing)

    logger.info("Indexing finished in %.1fs", time.perf_counter() - start)


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s - %(message)s",
    )
    main()
