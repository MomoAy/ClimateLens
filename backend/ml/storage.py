"""Where forecasts are stored. No torch import: the API reads these files too."""

from pathlib import Path

# Relative to backend/ (or /app in Docker, where ./backend/data is mounted).
FORECASTS_DIR = Path("data/forecasts")


def forecast_path(country_code: str, indicator_code: str) -> Path:
    return FORECASTS_DIR / f"{indicator_code}_{country_code}.json"
