"""
Generates synthetic completed queue records for ML development and training.
Clearly labeled as synthetic dev data per PRD Section 16.3 and 21.3.
"""

import json
import random
from pathlib import Path
from datetime import datetime

OUTPUT_PATH = Path(__file__).resolve().parent.parent / "models" / "synthetic_queue_history.json"

def generate_records(num_records: int = 1200):
    records = []
    
    # Hour multipliers: morning ramp, lunch rush, late afternoon rush
    hour_multipliers = {
        8: 0.9, 9: 1.0, 10: 1.1, 11: 1.25, 12: 1.35, 13: 1.3,
        14: 1.15, 15: 1.1, 16: 1.25, 17: 1.3, 18: 1.05, 19: 0.85
    }

    # Weekend / weekday multipliers
    day_multipliers = {
        0: 0.85, # Sunday
        1: 1.05, # Monday
        2: 1.0,  # Tuesday
        3: 1.0,  # Wednesday
        4: 1.05, # Thursday
        5: 1.2,  # Friday (busy)
        6: 1.25  # Saturday (peak)
    }

    for i in range(num_records):
        day_of_week = random.randint(0, 6)
        hour_of_day = random.randint(8, 19)
        people_ahead = random.randint(0, 15)
        recent_median_duration = round(random.uniform(10.0, 25.0), 1)

        hour_factor = hour_multipliers.get(hour_of_day, 1.0)
        day_factor = day_multipliers.get(day_of_week, 1.0)

        # Congestion delay when queue is long
        congestion = 1.0 + (0.02 * max(0, people_ahead - 5))

        # Expected wait = people_ahead * median_duration * factors + random gaussian noise
        expected_wait = people_ahead * recent_median_duration * hour_factor * day_factor * congestion
        noise = random.gauss(0, 2.5) # 2.5 minute standard deviation
        actual_wait = max(0.0, round(expected_wait + noise, 1))

        records.append({
            "record_id": f"syn-{i+1:04d}",
            "is_synthetic": True,
            "people_ahead": people_ahead,
            "day_of_week": day_of_week,
            "hour_of_day": hour_of_day,
            "recent_median_duration": recent_median_duration,
            "actual_wait_minutes": actual_wait,
        })

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2)

    print(f"[Synthetic Generator] Generated {len(records)} synthetic records saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    generate_records()
