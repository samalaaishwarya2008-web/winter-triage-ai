# WinterTriage AI — Cozy Pixel Edition (Full-Stack)

Full-stack health triage application combining:
- **Backend (`backend/`):** Python FastAPI, `scikit-learn` `RandomForestClassifier` (`model.joblib`), real SQLite history (`triage_history.db`), and live **Open-Meteo** Weather & US AQI.
- **Frontend (`frontend/`):** React + Vite + Tailwind CSS v4 + Leaflet map with **Cozy Night / Snowy Day** theme toggle, falling pixel snow toggle, **Nominatim** geocoding, **Overpass API** (5 km hospitals), and **OSRM** road routing.

## Project Location on Your PC
```
C:\Users\samal\.gemini\antigravity\scratch\winter-triage-ai
```

## Open & Run in VS Code (Fastest Way)

1. Open the folder (or double-click `winter-triage-ai.code-workspace`) in VS Code:
   ```powershell
   code "C:\Users\samal\.gemini\antigravity\scratch\winter-triage-ai"
   ```
2. Press **`Ctrl + Shift + B`** (default build task: **Run Full Stack (Backend + Frontend)**).
   - Starts **FastAPI** on `http://localhost:8000`
   - Starts **Vite** on `http://localhost:5173`
3. Open **`http://localhost:5173`** in your browser.

> You can also run **`Ctrl + Shift + P` → `Tasks: Run Task`** to pick any individual task (`Run Backend (FastAPI)`, `Run Frontend (Vite)`, `Train ML Model`, `Build Frontend`, `Lint Frontend`), or use **Run & Debug (`F5`)** to debug FastAPI.

## Manual Two-Terminal Method

### Terminal 1 — Backend
```powershell
cd backend
python -m pip install -r requirements.txt
python train_model.py
python -m uvicorn main:app --reload --port 8000
```

### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev -- --port 5173
```

## One-Click Launch (Outside VS Code)
Double-click **`start-app.bat`** (or run `./start-app.ps1`) to open both Backend and Frontend terminals automatically.

## Environment Variable (Optional)
Set `VITE_API_URL` in `frontend/.env` to point at a non-local FastAPI URL (defaults to `http://localhost:8000`).
