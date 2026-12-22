import os
from fastapi import FastAPI, HTTPException, status, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from .schemas import PredictionRequest, PredictionResponse, ModelInfoResponse
from .model_loader import model_instance

app = FastAPI(
    title="Que ML Wait Time Estimator",
    description="Microservice providing machine-learning wait time estimations and confidence intervals for Que",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SERVICE_TOKEN = os.getenv("ML_SERVICE_TOKEN")

def verify_token(authorization: str = Header(None)):
    if SERVICE_TOKEN:
        expected = f"Bearer {SERVICE_TOKEN}"
        if authorization != expected:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid ML service token")

@app.get("/health", tags=["System"])
def health():
    return {
        "status": "ok",
        "service": "que-ml-service",
        "version": "1.0.0",
        "model_loaded": model_instance.is_loaded,
    }

@app.get("/model-info", response_model=ModelInfoResponse, tags=["Model"])
def model_info():
    info = model_instance.get_info()
    return info

@app.post("/predict", dependencies=[Depends(verify_token)], response_model=PredictionResponse, tags=["Inference"])
def predict(req: PredictionRequest):
    # Verify model is available; if not loaded, reports status
    if not model_instance.is_loaded:
        # Return fallback calculation with is_fallback flag
        predicted, ci, version = model_instance.predict(
            req.people_ahead,
            req.day_of_week,
            req.hour_of_day,
            req.recent_median_duration,
        )
        return PredictionResponse(
            predicted_wait_minutes=predicted,
            confidence_interval=list(ci),
            model_version=version,
            is_fallback=True,
            evaluated_features=req.model_dump(),
        )

    predicted, ci, version = model_instance.predict(
        req.people_ahead,
        req.day_of_week,
        req.hour_of_day,
        req.recent_median_duration,
    )

    return PredictionResponse(
        predicted_wait_minutes=predicted,
        confidence_interval=list(ci),
        model_version=version,
        is_fallback=False,
        evaluated_features=req.model_dump(),
    )
