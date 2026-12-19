"""WinterTriage AI FastAPI backend: real ML predictions, SQLite check-in history, and live Open-Meteo environment data."""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import httpx
import joblib
import pandas as pd
from pydantic import BaseModel, Field

from train_model import FEATURE_COLUMNS, MODEL_PATH, train_and_save_model

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "triage_history.db"

# Symptom label metadata matching frontend chip IDs
SYMPTOM_LABELS: Dict[str, str] = {
    "sore_throat": "Sore Throat",
    "mild_fever": "Mild Fever",
    "high_fever": "High Fever >3 days",
    "dry_cough": "Dry Cough",
    "wet_cough": "Wet Cough",
    "body_ache": "Body Ache",
    "runny_nose": "Runny Nose",
    "nasal_congestion": "Nasal Congestion",
    "fatigue": "Fatigue",
    "headache": "Headache",
    "chest_tightness": "Chest Tightness",
    "trouble_breathing": "Trouble Breathing",
}

SYMPTOM_KEYWORDS: Dict[str, List[str]] = {
    "sore_throat": [
        "sore throat",
        "scratchy throat",
        "throat pain",
        "raw throat",
        "dry throat",
        "hurts to swallow",
        "painful swallowing",
        "hoarse",
        "irritated throat",
    ],
    "mild_fever": [
        "mild fever",
        "low fever",
        "low-grade fever",
        "slight fever",
        "feverish",
        "warm forehead",
        "99.",
        "100.",
    ],
    "high_fever": [
        "high fever",
        "spiking fever",
        "102",
        "103",
        "104",
        "fever over 3",
        "fever >3",
        "persistent fever",
        "chills and fever",
    ],
    "dry_cough": [
        "dry cough",
        "tickle cough",
        "hacking cough",
        "irritating cough",
        "tickle in throat",
        "coughing without mucus",
    ],
    "wet_cough": [
        "wet cough",
        "productive cough",
        "phlegm",
        "mucus cough",
        "coughing up",
        "chesty cough",
        "sputum",
    ],
    "body_ache": [
        "body ache",
        "body aches",
        "muscle ache",
        "muscle pain",
        "joint pain",
        "achy",
        "shivering",
        "chills",
        "sore muscles",
    ],
    "runny_nose": [
        "runny nose",
        "sneezing",
        "sniffling",
        "watery nose",
        "post-nasal drip",
        "postnasal drip",
    ],
    "nasal_congestion": [
        "nasal congestion",
        "blocked nose",
        "stuffy nose",
        "congested",
        "sinus pressure",
        "blocked sinus",
        "facial pressure",
        "cheek pressure",
    ],
    "fatigue": [
        "fatigue",
        "exhausted",
        "tiredness",
        "very tired",
        "low energy",
        "weakness",
        "drained",
        "lethargic",
    ],
    "headache": [
        "headache",
        "sinus headache",
        "head pain",
        "pressure behind eyes",
        "forehead pressure",
        "migraine",
    ],
    "chest_tightness": [
        "chest tightness",
        "tight chest",
        "chest pain",
        "pain in chest",
        "chest pressure",
        "heavy chest",
        "crushing chest",
        "squeezing chest",
    ],
    "trouble_breathing": [
        "trouble breathing",
        "difficulty breathing",
        "shortness of breath",
        "short of breath",
        "hard to breathe",
        "can't breathe",
        "cant breathe",
        "cannot breathe",
        "gasping",
        "breathless",
        "wheezing",
    ],
}

# Hardcoded emergency override rules (always evaluated before ML probabilities).
RED_FLAG_RULES: List[Dict[str, Any]] = [
    {
        "id": "trouble_breathing",
        "label": "Trouble Breathing",
        "symptom_key": "trouble_breathing",
        "reason": "Labored or difficult breathing can indicate pneumonia, severe asthma flare, or low oxygen levels.",
        "keywords": SYMPTOM_KEYWORDS["trouble_breathing"],
    },
    {
        "id": "chest_tightness",
        "label": "Chest Tightness / Pain",
        "symptom_key": "chest_tightness",
        "reason": "Chest tightness or pain requires urgent medical evaluation to rule out serious heart or lung emergencies.",
        "keywords": SYMPTOM_KEYWORDS["chest_tightness"],
    },
    {
        "id": "confusion",
        "label": "Confusion",
        "symptom_key": None,
        "reason": "New confusion, disorientation, or difficulty staying awake can signal hypoxia or severe systemic illness.",
        "keywords": [
            "confusion",
            "confused",
            "disoriented",
            "delirious",
            "slurred speech",
            "trouble staying awake",
            "fainting",
            "passed out",
        ],
    },
    {
        "id": "severe_dehydration",
        "label": "Severe Dehydration",
        "symptom_key": None,
        "reason": "Severe dehydration or inability to keep fluids down requires prompt clinical rehydration.",
        "keywords": [
            "severe dehydration",
            "severely dehydrated",
            "can't keep fluids",
            "cant keep fluids",
            "no urine",
            "not urinating",
            "dark urine",
            "extreme thirst",
            "dizzy when standing",
        ],
    },
]

# Clinical care templates mapped by real ML class predictions.
CONDITION_GUIDANCE: Dict[str, Dict[str, Any]] = {
    "Common Cold": {
        "short_tag": "Upper Respiratory Viral",
        "overview": "Mild viral upper respiratory infection typically peaking around days 2–4 and improving steadily with rest, warm fluids, and humid air.",
        "typical_duration": "5–8 days",
        "contagious": "High during days 1–4",
        "precautions": [
            "Wash hands for 20 seconds after coughing, sneezing, or touching shared surfaces.",
            "Keep bedroom humidity between 40–50% with a clean cool-mist humidifier.",
            "Gargle warm salt water 2–3 times daily to calm sore throat irritation.",
            "Wear a well-fitted mask around high-risk household members for the first 4 days.",
        ],
        "daily_rest_plan": [
            {"window": "Morning", "title": "Warm Reset & Steam", "detail": "Drink 300 ml warm water with lemon, take a steamy shower, and check temperature."},
            {"window": "Midday", "title": "Paced Low-Effort Window", "detail": "Skip strenuous exertion and take a 30–45 minute quiet rest block with head elevated."},
            {"window": "Evening", "title": "Saline & Throat Care", "detail": "Use isotonic saline spray before dinner and enjoy warm broth away from cold drafts."},
            {"window": "Night", "title": "Elevated Humidified Sleep", "detail": "Target 8.5–10 hours of sleep on an extra pillow to ease post-nasal drip."},
        ],
        "diet": {
            "eat": [
                {"item": "Ginger chicken or vegetable broth", "nutrient": "Electrolytes + Gingerols", "benefit": "Rehydrates, warms airways, and gently thins mucus."},
                {"item": "Raw honey in warm herbal tea", "nutrient": "Antioxidants + Demulcents", "benefit": "Coats irritated throat receptors to quiet coughing (adults & >1 yr)."},
                {"item": "Citrus, kiwi, or bell peppers", "nutrient": "Vitamin C + Bioflavonoids", "benefit": "Supports normal immune defense during viral recovery."},
                {"item": "Pumpkin seeds, lentils, or eggs", "nutrient": "Zinc + Protein", "benefit": "Aids antiviral response and mucosal tissue repair."},
            ],
            "avoid": [
                {"item": "Icy or ultra-cold drinks", "reason": "Can trigger throat irritation and worsen nasal tightness in winter."},
                {"item": "Alcohol & excess caffeine", "reason": "Increase mild dehydration and fragment restorative sleep."},
                {"item": "Heavy sugary desserts", "reason": "Provide minimal nutrients and can leave energy sluggish."},
            ],
        },
        "recovery_timeline": [
            {"day": "Day 1", "phase": "Onset", "focus": "Hydrate early", "expectations": "Scratchy throat, mild sniffles, light fatigue.", "tip": "Start warm fluids and bedside humidification right away."},
            {"day": "Days 2–3", "phase": "Peak Congestion", "focus": "Rest & saline", "expectations": "Heavier runny nose, sneezing, occasional mild fever or cough.", "tip": "Elevate your head at night and limit cold outdoor air."},
            {"day": "Days 4–5", "phase": "Turning the Corner", "focus": "Gentle pacing", "expectations": "Throat eases and energy stabilizes; mild cough may linger.", "tip": "Re-evaluate with telehealth if symptoms worsen after day 3."},
            {"day": "Days 6–8", "phase": "Resolution", "focus": "Rebuild stamina", "expectations": "Clearer breathing and normal appetite.", "tip": "Wait until fully rested before intense winter exercise."},
        ],
    },
    "Seasonal Flu": {
        "short_tag": "Systemic Viral Illness",
        "overview": "Influenza-like viral illness presenting with pronounced systemic symptoms such as fever, muscle aches, fatigue, headache, and dry cough.",
        "typical_duration": "7–10 days (fatigue may linger)",
        "contagious": "High; isolate until fever-free 24h",
        "precautions": [
            "Stay home until fever-free for at least 24 hours without fever-reducing medicine.",
            "Log morning and evening temperature and monitor breathing closely.",
            "Keep rooms gently ventilated without sitting directly in cold drafts.",
            "High-risk patients (Asthma/Diabetes) should ask a clinician promptly about antiviral options.",
        ],
        "daily_rest_plan": [
            {"window": "Morning", "title": "Temperature & Electrolyte Check", "detail": "Record oral temperature, drink 350 ml warm electrolyte fluid, eat light breakfast."},
            {"window": "Midday", "title": "Strict Bed-Rest Block", "detail": "Take 60–90 minutes of horizontal rest; layer breathable cotton for chills."},
            {"window": "Evening", "title": "Warm Refuel & Check-In", "detail": "Enjoy warm digestible soup or oats, log evening temp, and refresh bedside water."},
            {"window": "Night", "title": "Deep Immune Sleep", "detail": "Aim for 9–11 hours of uninterrupted rest to recover from systemic fever load."},
        ],
        "diet": {
            "eat": [
                {"item": "Oral rehydration broth or unsweetened coconut water", "nutrient": "Sodium + Potassium", "benefit": "Replaces fluids and electrolytes lost from fever and sweating."},
                {"item": "Oatmeal with mashed banana & cinnamon", "nutrient": "Gentle Carbs + Potassium", "benefit": "Supplies steady energy that is easy on a sensitive stomach."},
                {"item": "Poached eggs, tofu, or soft lentil dal", "nutrient": "Protein + B Vitamins", "benefit": "Preserves muscle strength and supports antibody production."},
                {"item": "Turmeric, garlic & ginger infusion", "nutrient": "Curcumin + Antioxidants", "benefit": "Helps soothe systemic aches and warm inflamed airways."},
            ],
            "avoid": [
                {"item": "Fried, greasy, or spicy meals", "reason": "Slow digestion and can trigger nausea during fever."},
                {"item": "Alcohol & energy drinks", "reason": "Worsen dehydration and mask exhaustion signals."},
                {"item": "Refined sugar spikes", "reason": "Can worsen fatigue swings and complicate diabetes glucose control."},
            ],
        },
        "recovery_timeline": [
            {"day": "Days 1–2", "phase": "Acute Fever", "focus": "Strict rest & fluids", "expectations": "Sudden chills, pronounced body aches, fatigue, fever, dry cough.", "tip": "Reach out to telehealth within 48h if you have Asthma or Diabetes."},
            {"day": "Days 3–4", "phase": "Peak Systemic Load", "focus": "Monitor trends", "expectations": "Persistent aches and exhaustion; fluctuating fever.", "tip": "Book a clinic or telehealth evaluation if fever continues past day 3."},
            {"day": "Days 5–6", "phase": "Fever Subsiding", "focus": "Rebuild hydration", "expectations": "Temperature settles, aches soften, dry cough lingers.", "tip": "Reintroduce protein-rich warm meals steadily."},
            {"day": "Days 7–10", "phase": "Gradual Recovery", "focus": "Protect energy", "expectations": "Steadier energy with mild exertion fatigue.", "tip": "Ease back into outdoor cold air gradually."},
        ],
    },
    "Acute Sinusitis": {
        "short_tag": "Sinus Inflammation & Pressure",
        "overview": "Inflammation and trapped mucus inside the sinus cavities, commonly triggered by winter colds, indoor dryness, or high particulate pollution.",
        "typical_duration": "7–12 days",
        "contagious": "Low post-viral; moderate early on",
        "precautions": [
            "Use preservative-free isotonic saline spray or distilled/boiled-water sinus rinse 1–2× daily.",
            "Apply a warm damp compress across cheeks and forehead for 10 minutes to aid drainage.",
            "Avoid dry forced-air heaters blowing directly at your face.",
            "Watch for symptoms worsening after initial improvement ('double sickening').",
        ],
        "daily_rest_plan": [
            {"window": "Morning", "title": "Steam & Sinus Clearance", "detail": "Warm steam shower followed by gentle saline spray and 300 ml warm herbal tea."},
            {"window": "Midday", "title": "Warm Compress Break", "detail": "15-minute screen break with a warm washcloth over cheekbones and bridge of nose."},
            {"window": "Evening", "title": "Hydration & Second Rinse", "detail": "Sip ginger-mint tea and use saline mist to clear thick mucus before bed."},
            {"window": "Night", "title": "Inclined Drainage Sleep", "detail": "Sleep slightly propped up with a clean humidifier beside the bed."},
        ],
        "diet": {
            "eat": [
                {"item": "Warm miso or vegetable broth", "nutrient": "Steam + Fluids + Minerals", "benefit": "Warm steam helps sinus passages relax and drain naturally."},
                {"item": "Pineapple or papaya", "nutrient": "Bromelain + Vitamin C", "benefit": "Natural enzymes studied for reducing mild nasal tissue swelling."},
                {"item": "Garlic, ginger & thyme tea", "nutrient": "Aromatic Phytochemicals", "benefit": "Gentle warmth loosens thick congestion."},
                {"item": "Leafy greens, walnuts & salmon", "nutrient": "Omega-3s + Antioxidants", "benefit": "Supports balanced inflammatory response in sinus linings."},
            ],
            "avoid": [
                {"item": "Alcoholic beverages", "reason": "Dilate nasal blood vessels and worsen facial sinus pressure."},
                {"item": "Tobacco smoke & harsh sprays", "reason": "Directly slow nasal cilia responsible for clearing mucus."},
                {"item": "Heavy chilled shakes", "reason": "Can feel thick and uncomfortable with active post-nasal drip."},
            ],
        },
        "recovery_timeline": [
            {"day": "Days 1–3", "phase": "Swelling & Blockage", "focus": "Loosen & humidify", "expectations": "Blocked nose, forehead heaviness, post-nasal drip.", "tip": "Use gentle saline sprays instead of forceful nose blowing."},
            {"day": "Days 4–6", "phase": "Peak Pressure", "focus": "Evaluate trend", "expectations": "Facial/cheek pressure, thick mucus, fatigue.", "tip": "Book medical evaluation if pain intensifies or fever climbs."},
            {"day": "Days 7–9", "phase": "Active Drainage", "focus": "Keep air moist", "expectations": "Pressure lifts and nasal airflow improves.", "tip": "Continue warm compresses and bedside humidity."},
            {"day": "Days 10–12", "phase": "Clearing Up", "focus": "Prevent relapse", "expectations": "Comfortable nasal breathing and restored energy.", "tip": "Monitor indoor humidity through the rest of winter."},
        ],
    },
    "Dry-Air Throat Irritation": {
        "short_tag": "Low-Humidity Environmental",
        "overview": "Non-infectious mucosal dryness driven by cold winter air, central heating, low indoor humidity, or elevated outdoor air pollutants.",
        "typical_duration": "1–4 days with humidity fix",
        "contagious": "Not contagious",
        "precautions": [
            "Target 40–50% indoor relative humidity using a clean humidifier.",
            "Wear a soft breathable scarf over mouth and nose outdoors in freezing wind.",
            "Sip room-temperature or warm water regularly instead of forceful throat clearing.",
            "Check heater ducts and air purifier filters if AQI is elevated.",
        ],
        "daily_rest_plan": [
            {"window": "Morning", "title": "Mucosal Rehydration", "detail": "Sip 300 ml warm water upon waking before extended talking."},
            {"window": "Midday", "title": "Voice Rest & Humid Break", "detail": "Keep warm herbal tea nearby and practice 2 minutes of calm nasal breathing hourly."},
            {"window": "Evening", "title": "Room Climate Adjustment", "detail": "Keep bedroom comfortably cool (18–20°C) and refill your humidifier."},
            {"window": "Night", "title": "Overnight Moisture Shield", "detail": "Sleep with bedside water, humidifier active, and focus on nasal breathing."},
        ],
        "diet": {
            "eat": [
                {"item": "Warm chamomile or licorice tea + honey", "nutrient": "Mucilage + Flavonoids", "benefit": "Directly coats dry throat lining and calms morning tickle cough."},
                {"item": "Pears or warm stewed apples", "nutrient": "Water + Soluble Fiber", "benefit": "Gentle, non-acidic winter hydration that glides easily."},
                {"item": "Avocado, olive oil, or chia pudding", "nutrient": "Healthy Fats + Vitamin E", "benefit": "Supports healthy mucosal membrane resilience."},
                {"item": "Plain warm water throughout the day", "nutrient": "Hydration", "benefit": "Maintains steady salivary protection for the throat."},
            ],
            "avoid": [
                {"item": "Excess coffee, strong black tea & alcohol", "reason": "Promote mild dehydration and worsen scratchy throat feeling."},
                {"item": "Very spicy, acidic, or salty crunchy foods", "reason": "Mechanically and chemically irritate dry throat lining."},
                {"item": "Constant strong menthol lozenges", "reason": "Heavy menthol use can paradoxically dry sensitive throat tissue."},
            ],
        },
        "recovery_timeline": [
            {"day": "Day 1", "phase": "Dryness Control", "focus": "Raise humidity", "expectations": "Scratchy morning throat and dry tickle cough; no fever.", "tip": "Set up a clean bedside humidifier and hydrate every hour."},
            {"day": "Day 2", "phase": "Tissue Soothing", "focus": "Protect voice", "expectations": "Smoother mornings; brief dryness in heated rooms.", "tip": "Sip warm water instead of clearing your throat."},
            {"day": "Day 3", "phase": "Stabilization", "focus": "Watch for shift", "expectations": "Minimal daytime irritation and normal energy.", "tip": "If fever or body aches start, re-run triage."},
            {"day": "Day 4", "phase": "Prevention", "focus": "Hold 40–50% RH", "expectations": "Resolved throat discomfort and calm breathing.", "tip": "Keep bedroom heat moderate overnight all winter."},
        ],
    },
    "Acute Bronchitis": {
        "short_tag": "Lower Airway Inflammation",
        "overview": "Inflammation of the bronchial airways causing persistent wet or dry cough, fatigue, and sometimes mild chest heaviness—often amplified by cold air or poor AQI.",
        "typical_duration": "10–14 days (cough may linger)",
        "contagious": "Moderate early on if viral",
        "precautions": [
            "Avoid outdoor cold-air exertion and wear an N95 mask on high-AQI days.",
            "Keep away from cigarette smoke, incense, wood smoke, and strong chemical fumes.",
            "Use warm steam and steady fluids to keep bronchial mucus thin and easy to clear.",
            "Monitor closely for wheezing, chest tightness, or worsening shortness of breath.",
        ],
        "daily_rest_plan": [
            {"window": "Morning", "title": "Gentle Airway Warm-Up", "detail": "Drink warm water, take a steamy shower, and check breathing ease and temperature."},
            {"window": "Midday", "title": "Air-Quality Protected Rest", "detail": "Stay indoors with air purifier running if AQI >100; rest quietly for 45–60 minutes."},
            {"window": "Evening", "title": "Warm Liquids & Chest Comfort", "detail": "Sip warm ginger-honey tea and perform slow relaxed nasal-to-lip breathing."},
            {"window": "Night", "title": "Propped Cough-Calm Sleep", "detail": "Elevate upper torso slightly with pillows and maintain clean 40–50% humidity."},
        ],
        "diet": {
            "eat": [
                {"item": "Warm turmeric-ginger broth or soup", "nutrient": "Fluids + Curcumin", "benefit": "Helps thin bronchial mucus and soothe airway irritation."},
                {"item": "Honey with warm water or thyme tea", "nutrient": "Antioxidants + Soothing Sugars", "benefit": "Calms persistent night coughing spasms naturally."},
                {"item": "Oily fish, flaxseeds, or walnuts", "nutrient": "Omega-3 Fatty Acids", "benefit": "Supports calmer lower-airway inflammatory response."},
                {"item": "Berries, spinach, and citrus", "nutrient": "Vitamin C + Polyphenols", "benefit": "Helps protect lung tissue during pollutant or viral stress."},
            ],
            "avoid": [
                {"item": "Cold carbonated drinks", "reason": "Cold air and bubbles can provoke sudden coughing fits."},
                {"item": "Smoked, charred, or heavily fried foods", "reason": "May feel heavy and aggravate cough discomfort."},
                {"item": "Alcohol & excessive caffeine", "reason": "Dry airway secretions, making mucus thicker to clear."},
            ],
        },
        "recovery_timeline": [
            {"day": "Days 1–3", "phase": "Airway Irritation", "focus": "Clean moist air", "expectations": "Dry or productive cough, fatigue, mild throat soreness.", "tip": "Run an indoor air purifier if outdoor AQI is elevated."},
            {"day": "Days 4–6", "phase": "Productive Cough", "focus": "Thin mucus", "expectations": "Persistent cough, heavier fatigue, possible mild fever.", "tip": "Schedule a telehealth or clinic visit to rule out pneumonia."},
            {"day": "Days 7–10", "phase": "Gradual Easing", "focus": "Protect lungs", "expectations": "Less frequent coughing and steadier stamina.", "tip": "Avoid cold outdoor running until breathing feels effortless."},
            {"day": "Days 11–14", "phase": "Airway Recovery", "focus": "Gentle return", "expectations": "Mild residual cough may linger; energy returns.", "tip": "Seek medical review if cough persists past 3 weeks."},
        ],
    },
}

MODEL = None


def init_db() -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS checkins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                predicted_condition TEXT NOT NULL,
                confidence REAL NOT NULL,
                triage_tier TEXT NOT NULL,
                duration_days INTEGER NOT NULL,
                symptoms_json TEXT NOT NULL,
                conditions_json TEXT NOT NULL,
                free_text TEXT,
                low_humidity_trigger INTEGER NOT NULL DEFAULT 0,
                high_aqi_trigger INTEGER NOT NULL DEFAULT 0,
                red_flags_json TEXT NOT NULL DEFAULT '[]',
                location_name TEXT,
                summary_text TEXT NOT NULL
            )
            """
        )
        conn.commit()


def ensure_model():
    global MODEL
    if not MODEL_PATH.exists():
        print("model.joblib missing — running train_model.py automatically...")
        MODEL = train_and_save_model(MODEL_PATH, verbose=True)
    else:
        MODEL = joblib.load(MODEL_PATH)
    return MODEL


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    ensure_model()
    yield


app = FastAPI(
    title="WinterTriage AI API",
    description="Real FastAPI backend with scikit-learn RandomForestClassifier, SQLite check-in history, and live Open-Meteo environment telemetry.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    selected_symptoms: List[str] = Field(default_factory=list)
    free_text: str = Field(default="")
    duration_days: int = Field(default=2, ge=1, le=60)
    existing_conditions: List[str] = Field(default_factory=list)
    low_humidity_trigger: bool = Field(default=False)
    high_aqi_trigger: bool = Field(default=False)
    location_name: Optional[str] = Field(default=None)


def _find_phrase(text: str, phrases: List[str]) -> Optional[str]:
    for phrase in phrases:
        if phrase in text:
            return phrase
    return None


def _aqi_category(aqi: Optional[float]) -> str:
    if aqi is None:
        return "Unavailable"
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Moderate"
    if aqi <= 150:
        return "Unhealthy for Sensitive Groups"
    if aqi <= 200:
        return "Unhealthy"
    if aqi <= 300:
        return "Very Unhealthy"
    return "Hazardous"


def _weather_code_label(code: Optional[int]) -> str:
    mapping = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Foggy",
        48: "Depositing rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        80: "Rain showers",
        85: "Snow showers",
        95: "Thunderstorm",
    }
    if code is None:
        return "Live conditions"
    return mapping.get(int(code), f"Weather code {code}")


def _row_to_checkin(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "predicted_condition": row["predicted_condition"],
        "confidence": row["confidence"],
        "triage_tier": row["triage_tier"],
        "duration_days": row["duration_days"],
        "symptoms": json.loads(row["symptoms_json"]),
        "existing_conditions": json.loads(row["conditions_json"]),
        "free_text": row["free_text"] or "",
        "low_humidity_trigger": bool(row["low_humidity_trigger"]),
        "high_aqi_trigger": bool(row["high_aqi_trigger"]),
        "red_flags": json.loads(row["red_flags_json"]),
        "location_name": row["location_name"],
        "summary_text": row["summary_text"],
    }


def _build_checklist(
    triage_tier: str,
    condition_name: str,
    has_asthma: bool,
    has_diabetes: bool,
    has_fever: bool,
    high_aqi: bool,
) -> List[Dict[str, str]]:
    items = [
        {
            "id": "n95_mask",
            "label": "Well-fitted N95 / KN95 mask",
            "detail": "Protects airways from winter viruses and outdoor particulates during travel.",
            "priority": "Essential",
        },
        {
            "id": "water_bottle",
            "label": "Warm water or electrolyte bottle",
            "detail": "Keeps throat hydrated and prevents dehydration while waiting.",
            "priority": "Essential",
        },
        {
            "id": "symptom_summary",
            "label": "Saved or printed Symptom Summary",
            "detail": "Onset duration, detected symptoms, ML match, and environmental triggers.",
            "priority": "Essential",
        },
        {
            "id": "id_meds",
            "label": "Photo ID, insurance card & medications list",
            "detail": "Speeds up check-in and helps clinicians review interactions safely.",
            "priority": "Recommended",
        },
    ]

    if has_fever:
        items.append({
            "id": "fever_log",
            "label": "Temperature readings & last fever-reducer time",
            "detail": "Helps clinicians evaluate accurate fever trajectory.",
            "priority": "Important",
        })
    if has_asthma:
        items.append({
            "id": "rescue_inhaler",
            "label": "Rescue inhaler (and spacer if used)",
            "detail": "Cold air and respiratory illness can trigger sudden airway tightness.",
            "priority": "Asthma Safety",
        })
    if has_diabetes:
        items.append({
            "id": "diabetes_kit",
            "label": "Blood glucose meter, strips & quick snack",
            "detail": f"Illness such as {condition_name} can shift blood sugar during wait times.",
            "priority": "Diabetes Safety",
        })
    if high_aqi:
        items.append({
            "id": "aqi_shield",
            "label": "Extra mask seal check (High AQI alert)",
            "detail": "Live outdoor air quality is elevated; limit unmasked outdoor exposure.",
            "priority": "Air Quality",
        })
    if triage_tier == "RED":
        items.insert(0, {
            "id": "emergency_contact",
            "label": "Call a companion or emergency services",
            "detail": "Never drive yourself when experiencing urgent red-flag symptoms.",
            "priority": "Urgent",
        })

    return items


@app.get("/health")
def health_check():
    model = ensure_model()
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_classes": list(model.classes_),
        "db_path": str(DB_PATH.name),
    }


@app.get("/environment")
async def get_environment(
    lat: Optional[float] = Query(default=None, ge=-90, le=90),
    lon: Optional[float] = Query(default=None, ge=-180, le=180),
    city: Optional[str] = Query(default=None, min_length=1),
):
    if (lat is None or lon is None) and not city:
        raise HTTPException(
            status_code=400,
            detail="Provide either lat & lon query parameters or a city name.",
        )

    resolved_name = city.strip() if city else "Current Location"

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            if city and (lat is None or lon is None):
                geo_resp = await client.get(
                    "https://geocoding-api.open-meteo.com/v1/search",
                    params={"name": city.strip(), "count": 1, "language": "en", "format": "json"},
                )
                geo_resp.raise_for_status()
                geo_data = geo_resp.json()
                results = geo_data.get("results") or []
                if not results:
                    raise HTTPException(status_code=404, detail=f"City '{city}' not found.")
                first = results[0]
                lat = float(first["latitude"])
                lon = float(first["longitude"])
                parts = [first.get("name"), first.get("admin1"), first.get("country")]
                resolved_name = ", ".join(p for p in parts if p)

            weather_req = client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code",
                    "timezone": "auto",
                },
            )
            aqi_req = client.get(
                "https://air-quality-api.open-meteo.com/v1/air-quality",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "us_aqi,pm2_5,pm10",
                    "timezone": "auto",
                },
            )
            weather_resp, aqi_resp = await weather_req, await aqi_req
            weather_resp.raise_for_status()
            aqi_resp.raise_for_status()

            weather_json = weather_resp.json()
            aqi_json = aqi_resp.json()

    except HTTPException:
        raise
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to fetch live Open-Meteo environment data: {exc}",
        ) from exc

    w_cur = weather_json.get("current") or {}
    a_cur = aqi_json.get("current") or {}

    temperature_c = w_cur.get("temperature_2m")
    humidity_pct = w_cur.get("relative_humidity_2m")
    feels_like_c = w_cur.get("apparent_temperature")
    wind_kmh = w_cur.get("wind_speed_10m")
    weather_code = w_cur.get("weather_code")
    us_aqi = a_cur.get("us_aqi")
    pm2_5 = a_cur.get("pm2_5")
    pm10 = a_cur.get("pm10")

    low_humidity_trigger = humidity_pct is not None and float(humidity_pct) < 35.0
    high_aqi_trigger = us_aqi is not None and float(us_aqi) > 100.0

    return {
        "location_name": resolved_name,
        "lat": lat,
        "lon": lon,
        "temperature_c": temperature_c,
        "feels_like_c": feels_like_c,
        "humidity_pct": humidity_pct,
        "wind_kmh": wind_kmh,
        "weather_code": weather_code,
        "weather_label": _weather_code_label(weather_code),
        "us_aqi": us_aqi,
        "aqi_category": _aqi_category(us_aqi),
        "pm2_5": pm2_5,
        "pm10": pm10,
        "low_humidity_trigger": low_humidity_trigger,
        "high_aqi_trigger": high_aqi_trigger,
        "observed_at": w_cur.get("time") or datetime.now(timezone.utc).isoformat(),
        "source": "Open-Meteo Live Weather & Air Quality APIs",
    }


@app.post("/predict")
def predict_condition(payload: PredictRequest):
    model = ensure_model()
    text_norm = (payload.free_text or "").strip().lower()

    # 1. Combine chip selections & free-text keyword matches
    matched_map: Dict[str, Dict[str, Any]] = {}
    for sym_id in payload.selected_symptoms:
        if sym_id in SYMPTOM_LABELS:
            matched_map[sym_id] = {
                "id": sym_id,
                "label": SYMPTOM_LABELS[sym_id],
                "source": "chip",
                "matched_text": None,
                "red_flag": sym_id in ("chest_tightness", "trouble_breathing"),
            }

    if text_norm:
        for sym_id, phrases in SYMPTOM_KEYWORDS.items():
            found = _find_phrase(text_norm, phrases)
            if found:
                if sym_id in matched_map:
                    matched_map[sym_id]["source"] = "both"
                    matched_map[sym_id]["matched_text"] = found
                else:
                    matched_map[sym_id] = {
                        "id": sym_id,
                        "label": SYMPTOM_LABELS[sym_id],
                        "source": "text",
                        "matched_text": found,
                        "red_flag": sym_id in ("chest_tightness", "trouble_breathing"),
                    }

    # 2. Deterministic RED flag emergency overrides
    triggered_red_flags: List[Dict[str, Any]] = []
    for rule in RED_FLAG_RULES:
        sym_key = rule["symptom_key"]
        from_chip = bool(sym_key and sym_key in payload.selected_symptoms)
        found_phrase = _find_phrase(text_norm, rule["keywords"]) if text_norm else None
        if from_chip or found_phrase:
            triggered_red_flags.append({
                "id": rule["id"],
                "label": rule["label"],
                "reason": rule["reason"],
                "source": "both" if (from_chip and found_phrase) else ("chip" if from_chip else "text"),
                "matched_text": found_phrase,
            })

    active_conditions = [c.lower() for c in payload.existing_conditions if c.lower() != "none"]
    has_asthma = "asthma" in active_conditions
    has_diabetes = "diabetes" in active_conditions
    safe_duration = max(1, min(60, int(payload.duration_days)))

    # 3. Deterministic 3-tier triage rules
    triage_reasons: List[str] = []
    if triggered_red_flags:
        triage_tier = "RED"
        triage_headline = "Urgent Red Flag Detected — Seek Immediate Care"
        triage_summary = (
            "A critical emergency override symptom was detected. Do not wait for home care—"
            "seek immediate urgent medical evaluation."
        )
        triage_actions = [
            "Call emergency services (911 / 112 / 108 / 999) if symptoms are severe or worsening.",
            "Do not drive yourself if breathless, dizzy, confused, or experiencing chest pain.",
            "Keep your airway upright and take your medication list with a companion.",
        ]
        for rf in triggered_red_flags:
            triage_reasons.append(f"Emergency override: {rf['label']}")
    else:
        if safe_duration > 3:
            triage_reasons.append(f"Symptoms lasted {safe_duration} days (>3 days threshold)")
        if "high_fever" in matched_map:
            triage_reasons.append("High Fever >3 days reported")
        if has_asthma:
            triage_reasons.append("Existing condition: Asthma increases airway flare risk")
        if has_diabetes:
            triage_reasons.append("Existing condition: Diabetes increases infection & glucose risk")
        if payload.high_aqi_trigger and ("dry_cough" in matched_map or "wet_cough" in matched_map):
            triage_reasons.append("Elevated live AQI (>100) combined with active cough")

        if triage_reasons:
            triage_tier = "YELLOW"
            triage_headline = "Moderate Caution — Book Clinic Visit or Telehealth"
            triage_summary = (
                "Persistent duration, elevated risk factors, or high fever warrant a professional "
                "telehealth check-in or early-morning outpatient visit."
            )
            triage_actions = [
                "Schedule a same-day telehealth visit or early-morning clinic appointment.",
                "Track temperature twice daily and monitor breathing ease.",
                "Wear a well-fitted N95 mask and use private transport if attending in person.",
            ]
        else:
            triage_tier = "GREEN"
            triage_headline = "Low Risk — Home Self-Care Recommended"
            triage_summary = (
                "Symptoms are mild and within the initial 3-day window with no Asthma/Diabetes "
                "or emergency red flags detected."
            )
            triage_actions = [
                "Prioritize rest, warm hydration, and clean 40–50% indoor humidity.",
                "Re-assess symptoms daily and switch to telehealth if they persist past day 3.",
                "Seek immediate care if chest tightness, breathing trouble, or confusion ever develop.",
            ]
            triage_reasons.append(
                f"Within ≤3 days ({safe_duration} {'day' if safe_duration == 1 else 'days'}) with no Asthma/Diabetes or red flags"
            )

    # 4. Real scikit-learn RandomForestClassifier predict_proba()
    feature_row = {
        "sore_throat": int("sore_throat" in matched_map),
        "mild_fever": int("mild_fever" in matched_map),
        "high_fever": int("high_fever" in matched_map),
        "dry_cough": int("dry_cough" in matched_map),
        "wet_cough": int("wet_cough" in matched_map),
        "body_ache": int("body_ache" in matched_map),
        "runny_nose": int("runny_nose" in matched_map),
        "nasal_congestion": int("nasal_congestion" in matched_map),
        "fatigue": int("fatigue" in matched_map),
        "headache": int("headache" in matched_map),
        "chest_tightness": int("chest_tightness" in matched_map),
        "trouble_breathing": int("trouble_breathing" in matched_map),
        "duration_days": safe_duration,
        "has_asthma": int(has_asthma),
        "has_diabetes": int(has_diabetes),
        "low_humidity_trigger": int(payload.low_humidity_trigger),
        "high_aqi_trigger": int(payload.high_aqi_trigger),
    }

    input_df = pd.DataFrame([feature_row], columns=FEATURE_COLUMNS)
    probabilities = model.predict_proba(input_df)[0]
    classes = list(model.classes_)

    ranked = sorted(
        [
            {"condition": cls_name, "probability": round(float(prob) * 100.0, 1)}
            for cls_name, prob in zip(classes, probabilities)
        ],
        key=lambda x: x["probability"],
        reverse=True,
    )

    top_condition_name = ranked[0]["condition"]
    top_confidence = ranked[0]["probability"]
    if top_confidence >= 65:
        confidence_label = "High Model Confidence"
    elif top_confidence >= 40:
        confidence_label = "Moderate Model Confidence"
    else:
        confidence_label = "Preliminary / Overlapping"

    guidance = CONDITION_GUIDANCE[top_condition_name]

    # 5. Doctor / Visit guidance for YELLOW & RED only
    visit_guidance = None
    if triage_tier in ("YELLOW", "RED"):
        is_red = triage_tier == "RED"
        visit_guidance = {
            "best_time_to_visit": (
                {
                    "window": "Immediate — Go Now / Call Emergency",
                    "secondary": "Do not wait for routine morning hours or telehealth",
                    "rationale": "Red-flag respiratory, chest, neurological, or dehydration symptoms need immediate physical evaluation.",
                }
                if is_red
                else {
                    "window": "Early Morning (8:00 AM – 10:00 AM)",
                    "secondary": "Or start with a same-day Telehealth video visit",
                    "rationale": "Clinics generally have shorter waits and lower viral crowding early in the morning.",
                }
            ),
            "safest_path": {
                "headline": (
                    "Request Emergency Transport or Driven Private Ride"
                    if is_red
                    else "Use Private Transport — Avoid Crowded Transit"
                ),
                "tips": (
                    [
                        "Call emergency services immediately if breathing is labored, chest pain is active, or dizziness occurs.",
                        "Have someone else drive; never drive yourself with red-flag symptoms.",
                        "Crack a window slightly for airflow and sit upright during transport.",
                    ]
                    if is_red
                    else [
                        "Use a personal vehicle, family ride, or private cab instead of crowded buses/trains.",
                        "Keep a window slightly cracked for fresh air and wear an N95 mask continuously.",
                        "Preview the hospital route below before leaving to minimize outdoor cold-air exposure.",
                    ]
                ),
            },
            "pre_visit_checklist": _build_checklist(
                triage_tier=triage_tier,
                condition_name=top_condition_name,
                has_asthma=has_asthma,
                has_diabetes=has_diabetes,
                has_fever=("mild_fever" in matched_map or "high_fever" in matched_map),
                high_aqi=payload.high_aqi_trigger,
            ),
        }

    # 6. Save real check-in to SQLite
    matched_symptoms_list = list(matched_map.values())
    symptom_labels = [s["label"] for s in matched_symptoms_list]
    summary_lines = [
        "WinterTriage AI — Clinical Check-In Summary",
        f"Triage Tier: {triage_tier}",
        f"ML Prediction: {top_condition_name} ({top_confidence:.1f}% probability)",
        f"Duration: {safe_duration} {'day' if safe_duration == 1 else 'days'}",
        f"Existing Conditions: {', '.join(c.title() for c in active_conditions) if active_conditions else 'None'}",
        f"Reported Symptoms: {', '.join(symptom_labels) if symptom_labels else 'None selected'}",
        f"Environmental Triggers: Humidity<35%={'Yes' if payload.low_humidity_trigger else 'No'}, AQI>100={'Yes' if payload.high_aqi_trigger else 'No'}",
    ]
    if payload.location_name:
        summary_lines.append(f"Location: {payload.location_name}")
    if payload.free_text.strip():
        summary_lines.append(f"Notes: {payload.free_text.strip()}")
    if triggered_red_flags:
        summary_lines.append(
            f"RED FLAGS: {', '.join(r['label'] for r in triggered_red_flags)}"
        )
    summary_text = "\n".join(summary_lines)

    created_at = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            """
            INSERT INTO checkins (
                created_at, predicted_condition, confidence, triage_tier,
                duration_days, symptoms_json, conditions_json, free_text,
                low_humidity_trigger, high_aqi_trigger, red_flags_json,
                location_name, summary_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                created_at,
                top_condition_name,
                top_confidence,
                triage_tier,
                safe_duration,
                json.dumps(symptom_labels),
                json.dumps(active_conditions),
                payload.free_text.strip(),
                int(payload.low_humidity_trigger),
                int(payload.high_aqi_trigger),
                json.dumps([r["label"] for r in triggered_red_flags]),
                payload.location_name,
                summary_text,
            ),
        )
        conn.commit()
        checkin_id = cursor.lastrowid

    return {
        "checkin_id": checkin_id,
        "created_at": created_at,
        "triage": {
            "tier": triage_tier,
            "headline": triage_headline,
            "summary": triage_summary,
            "reasons": triage_reasons,
            "actions": triage_actions,
        },
        "triggered_red_flags": triggered_red_flags,
        "prediction": {
            "condition": top_condition_name,
            "confidence": top_confidence,
            "confidence_label": confidence_label,
            "short_tag": guidance["short_tag"],
            "overview": guidance["overview"],
            "typical_duration": guidance["typical_duration"],
            "contagious": guidance["contagious"],
            "probabilities": ranked,
            "model_type": "RandomForestClassifier (scikit-learn)",
        },
        "matched_symptoms": matched_symptoms_list,
        "feature_vector": feature_row,
        "duration_days": safe_duration,
        "existing_conditions": active_conditions,
        "precautions": guidance["precautions"],
        "daily_rest_plan": guidance["daily_rest_plan"],
        "diet": guidance["diet"],
        "recovery_timeline": guidance["recovery_timeline"],
        "visit_guidance": visit_guidance,
        "symptom_summary_text": summary_text,
    }


@app.get("/history")
def get_history(limit: int = Query(default=30, ge=1, le=200)):
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM checkins ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return {"items": [_row_to_checkin(r) for r in rows]}


@app.delete("/history/{checkin_id}")
def delete_history_item(checkin_id: int):
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute("DELETE FROM checkins WHERE id = ?", (checkin_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail=f"Check-in {checkin_id} not found.")
    return {"deleted": True, "id": checkin_id}
