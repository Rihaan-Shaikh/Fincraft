@echo off
echo ====================================================
echo Starting FinCraft...
echo Starting Backend (FastAPI ML Server)...
start "FinCraft Backend" cmd /k "cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000"

echo Starting Frontend (Expo Server)...
start "FinCraft Frontend" cmd /k "npm install && npm start"

echo ====================================================
echo Both servers are booting up.
echo  - ML Backend will be available at http://localhost:8000
echo  - The Expo App can be accessed via Expo Go or 'w' for Desktop Web.
echo ====================================================
