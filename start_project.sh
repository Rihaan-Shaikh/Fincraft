#!/bin/bash
echo "===================================================="
echo "Starting FinCraft..."
echo "Starting Backend (FastAPI ML Server)..."

# Ensure dependencies are installed
(cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000) &

echo "Starting Frontend (Expo Server)..."
npm install && npm start &

echo "===================================================="
echo "Both servers are booting up. Press Ctrl+C to stop."
echo " - ML Backend will be available at http://localhost:8000"
echo " - The Expo App can be accessed via Expo Go or 'w' for Desktop Web."
echo "===================================================="

# Wait for background processes to finish
wait
