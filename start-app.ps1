# WinterTriage AI — Full-Stack Startup Script (PowerShell)
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"

Write-Host "Starting WinterTriage AI Backend (http://localhost:8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$BackendDir'; python -m uvicorn main:app --reload --port 8000"

Write-Host "Starting WinterTriage AI Frontend (http://localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$FrontendDir'; npm run dev -- --port 5173"

Write-Host "Both servers launched! Open http://localhost:5173 in your browser." -ForegroundColor Green
