@echo off
title WinterTriage AI Launcher
set "ROOT=%~dp0"

echo Starting WinterTriage AI Backend (http://localhost:8000)...
start "WinterTriage Backend" cmd /k "cd /d "%ROOT%backend" && python -m uvicorn main:app --reload --port 8000"

echo Starting WinterTriage AI Frontend (http://localhost:5173)...
start "WinterTriage Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev -- --port 5173"

echo.
echo Both servers started! Open http://localhost:5173 in your browser.
