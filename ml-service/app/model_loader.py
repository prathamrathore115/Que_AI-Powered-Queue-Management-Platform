import json
import os
from pathlib import Path
from typing import Optional, Dict, Any, Tuple

MODEL_FILE_PATH = Path(__file__).resolve().parent.parent / "models" / "wait_time_model.json"

class WaitTimeModel:
    def __init__(self):
        self.is_loaded = False
        self.model_data: Optional[Dict[str, Any]] = None
        self.load()

    def load(self):
        if MODEL_FILE_PATH.exists():
            try:
                with open(MODEL_FILE_PATH, "r", encoding="utf-8") as f:
                    self.model_data = json.load(f)
                    self.is_loaded = True
            except Exception as e:
                print(f"[ML-Service] Error loading model file: {e}")
                self.is_loaded = False
        else:
            self.is_loaded = False

    def predict(self, people_ahead: int, day_of_week: int, hour_of_day: int, recent_median_duration: float) -> Tuple[float, Tuple[float, float], str]:
        """
        Runs inference. If model is not loaded, uses fallback baseline formula.
        Returns: (predicted_minutes, (lower_ci, upper_ci), model_version)
        """
        if not self.is_loaded or not self.model_data:
            # Baseline formula: people_ahead * median_duration
            base = max(0.0, float(people_ahead * recent_median_duration))
            return base, (max(0.0, base * 0.8), base * 1.25), "baseline-fallback"

        coeffs = self.model_data.get("coefficients", {})
        intercept = self.model_data.get("intercept", 0.0)

        c_people = coeffs.get("people_ahead", 1.0)
        c_duration = coeffs.get("recent_median_duration", 0.95)
        hour_adjustments = self.model_data.get("hour_adjustments", {})
        day_adjustments = self.model_data.get("day_adjustments", {})

        # Peak hours adjustment factor
        hour_adj = hour_adjustments.get(str(hour_of_day), 1.0)
        day_adj = day_adjustments.get(str(day_of_week), 1.0)

        # Non-linear queuing queuing factor: slight congestion penalty as queue grows
        congestion_multiplier = 1.0 + (0.02 * max(0, people_ahead - 5))

        prediction = (
            intercept +
            (people_ahead * recent_median_duration * c_people)
        ) * hour_adj * day_adj * congestion_multiplier

        predicted = max(0.0, round(prediction, 1))

        # 90% confidence interval estimation based on test MAE
        mae = self.model_data.get("metrics", {}).get("test_mae", 3.5)
        lower = max(0.0, round(predicted - (mae * 1.5), 1))
        upper = round(predicted + (mae * 1.5), 1)

        version = self.model_data.get("model_version", "que-ml-ridge-v1")
        return predicted, (lower, upper), version

    def get_info(self) -> Dict[str, Any]:
        if not self.is_loaded or not self.model_data:
            return {"status": "no_model", "is_synthetic_dev_model": True}

        return {
            "status": "active",
            "model_version": self.model_data.get("model_version"),
            "trained_at": self.model_data.get("trained_at"),
            "algorithm": self.model_data.get("algorithm", "Ridge Regression with Temporal Scaling"),
            "metrics": self.model_data.get("metrics", {}),
            "is_synthetic_dev_model": self.model_data.get("is_synthetic_dev_model", True),
        }

model_instance = WaitTimeModel()
