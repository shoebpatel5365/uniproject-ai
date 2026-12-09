@echo off
echo =========================================================================
echo Starting UniProject AI - Full-Stack Application
echo =========================================================================

echo Starting Backend Server on http://localhost:8000 ...
start "UniProject AI Backend" cmd /k "cd backend && venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"

echo Starting Frontend Dev Server on http://localhost:5173 ...
start "UniProject AI Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo =========================================================================
echo Both servers started!
echo Frontend: http://localhost:5173
echo Backend API Docs: http://localhost:8000/docs
echo =========================================================================
