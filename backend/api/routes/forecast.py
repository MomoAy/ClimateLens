import json
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from api.schemas import ForecastOut
from ml.storage import forecast_path

router = APIRouter(tags=["forecast"])

# Codes only (letters, digits, underscore): they become part of a file name.
CODE = Query(pattern=r"^[A-Za-z0-9_]{1,50}$")


@router.get("/forecast", response_model=ForecastOut)
def get_forecast(
    country: Annotated[str, CODE],
    indicator: Annotated[str, CODE],
):
    path = forecast_path(country, indicator)
    if not path.is_file():
        raise HTTPException(
            status_code=404,
            detail=f"No forecast for country '{country}' and indicator '{indicator}'",
        )
    return json.loads(path.read_text(encoding="utf-8"))
