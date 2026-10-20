from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class PredictionRequest(BaseModel):
    people_ahead: int = Field(ge=0, description="Count of customers waiting ahead in queue")
    day_of_week: int = Field(ge=0, le=6, description="0 = Sunday, 1 = Monday ... 6 = Saturday")
    hour_of_day: int = Field(ge=0, le=23, description="Hour of day in 24h format")
    recent_median_duration: float = Field(gt=0, default=15.0, description="Median service duration in minutes")

class PredictionResponse(BaseModel):
    predicted_wait_minutes: float = Field(description="Point estimate of wait time in minutes")
    confidence_interval: List[float] = Field(description="[lower_bound, upper_bound] in minutes")
    model_version: str = Field(description="Model artifact version identifier")
    is_fallback: bool = Field(default=False, description="True if heuristic/fallback was used")
    evaluated_features: Optional[Dict[str, Any]] = None

class ModelInfoResponse(BaseModel):
    status: str
    model_version: Optional[str] = None
    trained_at: Optional[str] = None
    algorithm: Optional[str] = None
    metrics: Optional[Dict[str, float]] = None
    is_synthetic_dev_model: bool = True
