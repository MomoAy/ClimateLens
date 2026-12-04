import json
import logging
import re
import time
from pathlib import Path

import pandas as pd
import requests

logger = logging.getLogger(__name__)

TITLES_PATH = Path(__file__).with_name("wikipedia_titles.txt")
CACHE_DIR = Path("data/raw/wikipedia")

API_URL = "https://en.wikipedia.org/w/api.php"
USER_AGENT = "ClimateLens/0.1 (student project: open climate data visualisation and search)"
REQUEST_PAUSE_S = 1.0
MAX_RETRIES = 5

SOURCE = {
    "name": "Wikipedia",
    "url": "https://en.wikipedia.org",
    "license": "CC BY-SA 4.0",
}

# Level-2 sections without useful text for search.
SKIPPED_SECTIONS = {
    "see also",
    "references",
    "notes",
    "notes and references",
    "footnotes",
    "citations",
    "sources",
    "bibliography",
    "works cited",
    "further reading",
    "external links",
}

HEADING_RE = re.compile(r"^(=+)\s*(.*?)\s*\1$")
# "Climate of France", "Climate change in the United States" -> country name
COUNTRY_TITLE_RE = re.compile(r"^Climate(?: change)? (?:of|in) (?:the )?(.+)$")


def read_titles(path=TITLES_PATH):
    titles = []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            titles.append(line)
    return titles


def cache_path(title):
    return CACHE_DIR / (re.sub(r"[^\w-]+", "_", title).strip("_") + ".json")


def fetch_page(http, title):
    params = {
        "action": "query",
        "prop": "extracts|info",
        "explaintext": 1,
        "inprop": "url",
        "redirects": 1,
        "titles": title,
        "format": "json",
        "formatversion": 2,
    }
    for attempt in range(MAX_RETRIES):
        response = http.get(API_URL, params=params, timeout=30)
        if response.status_code != 429:
            break
        wait = float(response.headers.get("Retry-After", 5 * 2**attempt))
        logger.warning("Rate limited on %r, retrying in %.0fs", title, wait)
        time.sleep(wait)
    response.raise_for_status()
    return response.json()


def extract(titles_path=TITLES_PATH):
    titles = read_titles(titles_path)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    http = requests.Session()
    http.headers["User-Agent"] = USER_AGENT

    responses = []
    downloaded = 0
    for title in titles:
        path = cache_path(title)
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
        else:
            if downloaded:
                time.sleep(REQUEST_PAUSE_S)
            data = fetch_page(http, title)
            path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            downloaded += 1
        responses.append(data)

    logger.info(
        "%d titles: %d downloaded, %d from cache",
        len(titles),
        downloaded,
        len(titles) - downloaded,
    )
    return responses


def clean_content(text):
    paragraphs = []
    skipping = False
    for line in text.splitlines():
        heading = HEADING_RE.match(line.strip())
        if heading:
            level, name = len(heading.group(1)), heading.group(2)
            if level == 2:
                skipping = name.lower() in SKIPPED_SECTIONS
            if not skipping:
                paragraphs.append("")
                paragraphs.append(name)
                paragraphs.append("")
            continue
        if not skipping:
            paragraphs.append(line.rstrip())
    return re.sub(r"\n{3,}", "\n\n", "\n".join(paragraphs)).strip()


def country_code_for(titles, country_codes):
    for title in titles:
        match = COUNTRY_TITLE_RE.match(title)
        if match and match.group(1) in country_codes:
            return country_codes[match.group(1)]
    return None


def transform(responses, country_codes=None):
    country_codes = country_codes or {}
    documents = {}
    for data in responses:
        query = data.get("query", {})
        # "Climate of Germany" redirects to "Geography of Germany": keep the requested title too.
        requested = [redirect["from"] for redirect in query.get("redirects", [])]
        for page in query.get("pages", []):
            if page.get("missing") or page.get("invalid"):
                logger.warning("Skipping missing page: %s", page.get("title"))
                continue
            content = clean_content(page.get("extract", ""))
            if not content:
                logger.warning("Skipping empty page: %s", page["title"])
                continue
            external_id = str(page["pageid"])
            documents[external_id] = {
                "external_id": external_id,
                "title": page["title"],
                "url": page["fullurl"],
                "content": content,
                "country_code": country_code_for([page["title"], *requested], country_codes),
            }

    return pd.DataFrame(
        list(documents.values()),
        columns=["external_id", "title", "url", "content", "country_code"],
    )
