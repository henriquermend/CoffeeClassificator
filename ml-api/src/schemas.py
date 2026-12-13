from pydantic import BaseModel, Field


class DetectionBoxSchema(BaseModel):
    x1: float = Field(..., ge=0.0, le=1.0)
    y1: float = Field(..., ge=0.0, le=1.0)
    x2: float = Field(..., ge=0.0, le=1.0)
    y2: float = Field(..., ge=0.0, le=1.0)
    label: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class MaturationSummarySchema(BaseModel):
    counts: dict[str, int]
    percentages: dict[str, float]
    total_detections: int
    dominant_stage: str
    avg_confidence: float
    quality_score: float
    harvest_recommendation: str


class ScanResponseSchema(BaseModel):
    detections: list[DetectionBoxSchema]
    summary: MaturationSummarySchema
    inference_time_ms: float
    model_version: str
    task_mode: str


class ModelUploadResponseSchema(BaseModel):
    status: str
    model_version: str
    model_path: str
    message: str


class CultivarSchema(BaseModel):
    id: str
    code: str
    name: str
    scientific_name: str
    origin: str
    altitude: str
    caffeine: str
    rarity: str
    acidity: int = Field(..., ge=1, le=10)
    body: int = Field(..., ge=1, le=10)
    sweetness: int = Field(..., ge=1, le=10)
    price_estimate: str
    flavor_notes: list[str]
    image_url: str | None = None
    notes: str
