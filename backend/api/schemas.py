import datetime

from pydantic import BaseModel, ConfigDict


class CountryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    name: str
    kind: str
    continent: str | None


class IndicatorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    name: str
    unit: str
    frequency: str
    description: str | None
    source: str


class SeriesPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    period: datetime.date
    value: float


class SeriesOut(BaseModel):
    country: str
    indicator: str
    unit: str
    points: list[SeriesPoint]


class MapValue(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    country: str
    value: float


class MapOut(BaseModel):
    indicator: str
    year: int
    unit: str
    values: list[MapValue]


class ForecastModels(BaseModel):
    lstm: list[SeriesPoint]
    linear: list[SeriesPoint]


class ForecastMetrics(BaseModel):
    mae: float
    rmse: float


class ForecastOut(BaseModel):
    country: str
    indicator: str
    unit: str
    generated_at: datetime.datetime
    history: list[SeriesPoint]
    forecasts: ForecastModels
    test_metrics: dict[str, ForecastMetrics]


class SearchResult(BaseModel):
    chunk_id: int
    document_title: str
    url: str
    text: str
    headline: str
    score: float
