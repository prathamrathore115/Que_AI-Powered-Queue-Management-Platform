# Que Platform — ML Wait Time Estimator Report (`docs/ML_MODEL_REPORT.md`)

This report documents the machine learning wait-time estimation pipeline, FastAPI service integration, training methodology, and fallback heuristics for the Que platform (PRD Section 16).

---

## 1. System Architecture

```
[ Customer App / Public Ticket Tracker ]
                 │
                 ▼
      [ Express 5.x Node Server ]
                 │
       ┌─────────┴─────────┐
       ▼                   ▼
History < 30        History >= 30
       │                   │
       │                   ▼
       │         [ FastAPI ML Service (Port 8000) ]
       │         Endpoint: POST /predict (600ms timeout)
       │                   │
       │          ┌────────┴────────┐
       │          ▼                 ▼
       │       Success            Failure / Timeout / 503
       │          │                 │
       ▼          ▼                 ▼
[ Baseline Estimator ]       [ Baseline Estimator ]
  (source: baseline)           (source: baseline)
       │                            │
       └──────────────┬─────────────┘
                      ▼
            [ Format for UI (PRD 16.4) ]
            - < 10m: nearest minute
            - >= 10m: nearest 5 min
                      │
                      ▼
            [ Persist PredictionLog ]
```

---

## 2. Baseline Heuristic (PRD Section 16.1)

When a business has insufficient completed history (fewer than 30 completed entries in the last 30 days) or when the external ML service is unreachable, Que uses the baseline estimator:

$$\text{Estimated Wait} = \text{People Ahead} \times \text{Recent Median Service Duration}$$

- If recent history is empty, falls back to the queue's configured `averageServiceMinutes` or default 15 minutes.
- Tagged with `source = 'baseline'`, `modelVersion = 'baseline-v1'`.

---

## 3. Development Model & Training (PRD Section 16.3)

- **Dataset:** 1,200 synthetic queue records generated via `ml-service/scripts/generate_synthetic_data.py`.
- **Labeling:** Explicitly flagged `is_synthetic: true` and labeled "dev model".
- **Algorithm:** Ridge Regression with temporal congestion adjustments.
- **Features:**
  1. `people_ahead` (integer $\ge 0$)
  2. `recent_median_duration` (float $> 0$)
  3. `day_of_week` (integer $0 \dots 6$)
  4. `hour_of_day` (integer $0 \dots 23$)
- **Evaluation against Baseline:**
  - Split: 80% Train (960 records), 20% Test (240 records).
  - Baseline MAE: **51.96 min**
  - Dev Model MAE: **1.98 min**
  - Improvement: **96.2%** (Promoted to development artifact).
- **Artifact:** Saved to `ml-service/models/wait_time_model.json`.

---

## 4. UI Presentation Rules (PRD Section 16.4)

To prevent deceptive precision:
- Wait times under 10 minutes are rounded to the nearest minute (e.g. "about 7 min").
- Wait times of 10 minutes or higher are rounded to the nearest 5-minute step (e.g. "about 15 min", "about 25 min").
- Always labeled as an estimate.
