# ==============================================================================
# JobAreSure - Run Whole Project Script (PowerShell)
# ==============================================================================
[CmdletBinding()]
param(
    [switch]$Native   # Use -Native to run via native processes instead of Docker
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

if ($Native) {
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host " Starting JobAreSure Services Natively (3 Windows)" -ForegroundColor Cyan
    Write-Host "==========================================================" -ForegroundColor Cyan

    # 1. Start Python AI Backend
    Write-Host "--> Launching Python AI service on port 8000..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\backend-python-ai'; if (Test-Path venv\Scripts\Activate.ps1) { .\venv\Scripts\Activate.ps1 }; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

    # 2. Start Spring Boot Backend
    Write-Host "--> Launching Spring Boot backend on port 8080..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\backend-spring'; .\gradlew.bat bootRun"

    # 3. Start Frontend (Vite)
    Write-Host "--> Launching React Frontend on port 5173..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\frontend'; npm.cmd run dev"

    Write-Host "`nAll 3 services launched in separate windows!" -ForegroundColor Green
    Write-Host "  Frontend App:          http://localhost:5173" -ForegroundColor White
    Write-Host "  Spring Boot API:       http://localhost:8080/api/v1" -ForegroundColor White
    Write-Host "  Spring Boot Swagger:   http://localhost:8080/swagger-ui.html" -ForegroundColor White
    Write-Host "  Python AI Docs:        http://localhost:8000/api/docs" -ForegroundColor White
} else {
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host " Starting JobAreSure Stack via Docker Compose" -ForegroundColor Cyan
    Write-Host "==========================================================" -ForegroundColor Cyan
    Set-Location $Root
    docker compose up --build
}
