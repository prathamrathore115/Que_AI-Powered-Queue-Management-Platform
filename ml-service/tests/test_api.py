import unittest
import sys
from pathlib import Path
from fastapi.testclient import TestClient

# Add ml-service to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app

class TestMLService(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health_check(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["service"], "que-ml-service")

    def test_model_info(self):
        res = self.client.get("/model-info")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn(data["status"], ["active", "no_model"])
        self.assertTrue(data["is_synthetic_dev_model"])

    def test_predict_schema_validation(self):
        # Negative people_ahead rejected
        res = self.client.post("/predict", json={
            "people_ahead": -1,
            "day_of_week": 2,
            "hour_of_day": 14,
            "recent_median_duration": 15.0
        })
        self.assertEqual(res.status_code, 422)

        # Hour out of range rejected
        res = self.client.post("/predict", json={
            "people_ahead": 3,
            "day_of_week": 2,
            "hour_of_day": 25,
            "recent_median_duration": 15.0
        })
        self.assertEqual(res.status_code, 422)

    def test_predict_success(self):
        res = self.client.post("/predict", json={
            "people_ahead": 4,
            "day_of_week": 3,
            "hour_of_day": 12,
            "recent_median_duration": 15.0
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("predicted_wait_minutes", data)
        self.assertGreater(data["predicted_wait_minutes"], 0)
        self.assertEqual(len(data["confidence_interval"]), 2)
        self.assertLessEqual(data["confidence_interval"][0], data["predicted_wait_minutes"])
        self.assertGreaterEqual(data["confidence_interval"][1], data["predicted_wait_minutes"])

if __name__ == "__main__":
    unittest.main()
