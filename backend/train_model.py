"""Train a real RandomForestClassifier for WinterTriage AI and save to backend/model.joblib."""

from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split

FEATURE_COLUMNS: List[str] = [
    "sore_throat",
    "mild_fever",
    "high_fever",
    "dry_cough",
    "wet_cough",
    "body_ache",
    "runny_nose",
    "nasal_congestion",
    "fatigue",
    "headache",
    "chest_tightness",
    "trouble_breathing",
    "duration_days",
    "has_asthma",
    "has_diabetes",
    "low_humidity_trigger",
    "high_aqi_trigger",
]

MODEL_PATH = Path(__file__).resolve().parent / "model.joblib"

# Realistic clinical symptom-probability profiles per respiratory condition.
CONDITION_PROFILES: Dict[str, Dict] = {
    "Common Cold": {
        "probs": {
            "sore_throat": 0.76,
            "mild_fever": 0.34,
            "high_fever": 0.04,
            "dry_cough": 0.48,
            "wet_cough": 0.18,
            "body_ache": 0.22,
            "runny_nose": 0.88,
            "nasal_congestion": 0.74,
            "fatigue": 0.46,
            "headache": 0.28,
            "chest_tightness": 0.04,
            "trouble_breathing": 0.02,
            "has_asthma": 0.14,
            "has_diabetes": 0.12,
            "low_humidity_trigger": 0.32,
            "high_aqi_trigger": 0.18,
        },
        "duration_range": (1, 7),
    },
    "Seasonal Flu": {
        "probs": {
            "sore_throat": 0.42,
            "mild_fever": 0.28,
            "high_fever": 0.80,
            "dry_cough": 0.68,
            "wet_cough": 0.14,
            "body_ache": 0.90,
            "runny_nose": 0.26,
            "nasal_congestion": 0.28,
            "fatigue": 0.93,
            "headache": 0.72,
            "chest_tightness": 0.12,
            "trouble_breathing": 0.08,
            "has_asthma": 0.18,
            "has_diabetes": 0.18,
            "low_humidity_trigger": 0.25,
            "high_aqi_trigger": 0.20,
        },
        "duration_range": (2, 10),
    },
    "Acute Sinusitis": {
        "probs": {
            "sore_throat": 0.30,
            "mild_fever": 0.34,
            "high_fever": 0.12,
            "dry_cough": 0.20,
            "wet_cough": 0.32,
            "body_ache": 0.26,
            "runny_nose": 0.68,
            "nasal_congestion": 0.94,
            "fatigue": 0.58,
            "headache": 0.89,
            "chest_tightness": 0.05,
            "trouble_breathing": 0.03,
            "has_asthma": 0.16,
            "has_diabetes": 0.14,
            "low_humidity_trigger": 0.42,
            "high_aqi_trigger": 0.34,
        },
        "duration_range": (4, 14),
    },
    "Dry-Air Throat Irritation": {
        "probs": {
            "sore_throat": 0.93,
            "mild_fever": 0.03,
            "high_fever": 0.01,
            "dry_cough": 0.76,
            "wet_cough": 0.04,
            "body_ache": 0.04,
            "runny_nose": 0.08,
            "nasal_congestion": 0.12,
            "fatigue": 0.14,
            "headache": 0.10,
            "chest_tightness": 0.04,
            "trouble_breathing": 0.02,
            "has_asthma": 0.16,
            "has_diabetes": 0.10,
            "low_humidity_trigger": 0.86,
            "high_aqi_trigger": 0.38,
        },
        "duration_range": (1, 5),
    },
    "Acute Bronchitis": {
        "probs": {
            "sore_throat": 0.36,
            "mild_fever": 0.38,
            "high_fever": 0.18,
            "dry_cough": 0.46,
            "wet_cough": 0.84,
            "body_ache": 0.36,
            "runny_nose": 0.24,
            "nasal_congestion": 0.28,
            "fatigue": 0.72,
            "headache": 0.24,
            "chest_tightness": 0.56,
            "trouble_breathing": 0.28,
            "has_asthma": 0.36,
            "has_diabetes": 0.18,
            "low_humidity_trigger": 0.34,
            "high_aqi_trigger": 0.58,
        },
        "duration_range": (5, 16),
    },
}


def generate_training_dataframe(rows_per_class: int = 120, seed: int = 42) -> pd.DataFrame:
    """Generate a balanced 600-row realistic respiratory symptom dataset."""
    rng = np.random.default_rng(seed)
    records = []

    for label, profile in CONDITION_PROFILES.items():
        low_d, high_d = profile["duration_range"]
        probs = profile["probs"]

        for _ in range(rows_per_class):
            row = {}
            for col in FEATURE_COLUMNS:
                if col == "duration_days":
                    row[col] = int(rng.integers(low_d, high_d + 1))
                else:
                    row[col] = int(rng.random() < probs[col])

            # Mild clinical coherence rules
            if row["high_fever"] == 1 and rng.random() < 0.75:
                row["mild_fever"] = 0
            if label == "Seasonal Flu" and row["high_fever"] == 0 and row["mild_fever"] == 0:
                row["mild_fever"] = 1
            if label == "Dry-Air Throat Irritation":
                row["sore_throat"] = 1
            if label == "Acute Bronchitis" and row["wet_cough"] == 0 and row["dry_cough"] == 0:
                row["wet_cough"] = 1

            row["condition"] = label
            records.append(row)

    df = pd.DataFrame(records)
    return df.sample(frac=1.0, random_state=seed).reset_index(drop=True)


def train_and_save_model(model_path: Optional[Path] = None, verbose: bool = True) -> RandomForestClassifier:
    target_path = Path(model_path) if model_path else MODEL_PATH
    target_path.parent.mkdir(parents=True, exist_ok=True)

    df = generate_training_dataframe(rows_per_class=120, seed=42)
    X = df[FEATURE_COLUMNS]
    y = df["condition"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=260,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)

    joblib.dump(model, target_path)

    if verbose:
        print(f"Dataset size: {len(df)} rows ({len(df['condition'].unique())} classes)")
        print(f"Holdout accuracy: {acc * 100:.1f}%")
        print(classification_report(y_test, y_pred, digits=3))
        print(f"Saved model to: {target_path}")

    return model


if __name__ == "__main__":
    train_and_save_model()
