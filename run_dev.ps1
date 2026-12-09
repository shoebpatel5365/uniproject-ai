Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "Starting UniProject AI - Full-Stack Application" -ForegroundColor Green
Write-Host "=========================================================================" -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; .\venv\Scripts\Activate.ps1; uvicorn app.main:app --reload --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "Both servers launched in dedicated PowerShell windows!" -ForegroundColor Green
Write-Host "Frontend:        http://localhost:5173" -ForegroundColor Yellow
Write-Host "Backend API:     http://localhost:8000" -ForegroundColor Yellow
Write-Host "API Swagger UI:  http://localhost:8000/docs" -ForegroundColor Yellow
Write-Host "=========================================================================" -ForegroundColor Cyan
