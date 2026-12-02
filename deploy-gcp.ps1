# ==============================================================================
# JobAreSure - Google Cloud Deployment Script for PowerShell (Windows)
# ==============================================================================
[CmdletBinding()]
param(
    [string]$ProjectId = "",
    [string]$Region = "us-central1",
    [string]$Repository = "jobaresure-repo",
    [string]$DbHost = "",
    [string]$CloudSqlInstance = ""
)

# NOTE: "Stop" makes PowerShell treat ANY stderr output from native commands
# (gcloud, docker) as a fatal error. Both tools write normal progress/info to
# stderr, so we use "Continue" and check $LASTEXITCODE explicitly instead.
$ErrorActionPreference = "Continue"

function Assert-Success {
    param([string]$Message)
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAILED] $Message (exit code $LASTEXITCODE)" -ForegroundColor Red
        exit 1
    }
}

if (-not $ProjectId) {
    try {
        $ProjectId = (gcloud config get-value project 2>$null).Trim()
    } catch {}
}

if (-not $ProjectId) {
    Write-Host "ERROR: GCP project ID not found. Pass -ProjectId <YOUR_PROJECT_ID> or run 'gcloud config set project <YOUR_PROJECT_ID>'." -ForegroundColor Red
    exit 1
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " JobAreSure Google Cloud Deployment" -ForegroundColor Cyan
Write-Host " Project:    $ProjectId" -ForegroundColor Cyan
Write-Host " Region:     $Region" -ForegroundColor Cyan
Write-Host " Repository: $Repository" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Enable GCP Services
Write-Host "`n--> Step 1: Enabling required GCP services..." -ForegroundColor Yellow
gcloud services enable `
    run.googleapis.com `
    artifactregistry.googleapis.com `
    cloudbuild.googleapis.com `
    sqladmin.googleapis.com `
    secretmanager.googleapis.com `
    --project=$ProjectId
Assert-Success "Enabling GCP services failed"

# 2. Artifact Registry repository
Write-Host "`n--> Step 2: Ensuring Artifact Registry exists..." -ForegroundColor Yellow
gcloud artifacts repositories describe $Repository --location=$Region --project=$ProjectId *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Creating repository $Repository in $Region..."
    gcloud artifacts repositories create $Repository `
        --repository-format=docker `
        --location=$Region `
        --description="Docker repository for JobAreSure microservices" `
        --project=$ProjectId
    Assert-Success "Could not create Artifact Registry repository"
} else {
    Write-Host "Repository $Repository already exists."
}

$RegistryUrl = "$Region-docker.pkg.dev/$ProjectId/$Repository"
gcloud auth configure-docker "$Region-docker.pkg.dev" --quiet
Assert-Success "Docker auth configuration failed"

# 3. Python AI Backend
Write-Host "`n--> Step 3: Building & Deploying Python AI Backend..." -ForegroundColor Yellow
$AiImage = "$RegistryUrl/ai-backend:latest"
docker build -t $AiImage ./backend-python-ai
Assert-Success "AI backend docker build failed (is Docker Desktop running?)"
docker push $AiImage
Assert-Success "AI backend docker push failed"

gcloud run deploy jobaresure-ai-backend `
    --image=$AiImage `
    --platform=managed `
    --region=$Region `
    --allow-unauthenticated `
    --set-env-vars="CORS_ORIGINS=*" `
    --memory=1Gi `
    --cpu=1 `
    --project=$ProjectId
Assert-Success "AI backend deploy failed"

$AiServiceUrl = (gcloud run services describe jobaresure-ai-backend --region=$Region --format='value(status.url)' --project=$ProjectId 2>$null).Trim()
Assert-Success "Could not read AI backend URL"
Write-Host "[OK] Python AI Backend deployed at: $AiServiceUrl" -ForegroundColor Green

# 4. Spring Boot Backend
Write-Host "`n--> Step 4: Building & Deploying Spring Boot Backend..." -ForegroundColor Yellow
$BackendImage = "$RegistryUrl/backend:latest"
docker build -t $BackendImage ./backend-spring
Assert-Success "Spring Boot docker build failed"
docker push $BackendImage
Assert-Success "Spring Boot docker push failed"

$SpringEnv = "AI_SERVICE_URL=$AiServiceUrl,CORS_ALLOWED_ORIGINS=*,JPA_DDL_AUTO=update,DB_USERNAME=jobassure_user,DB_PASSWORD=Jobassure@2026Strong"
if ($DbHost) {
    $SpringEnv += ",DB_URL=jdbc:mysql://${DbHost}:3306/jobaresure?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC"
}

$ExtraArgs = @()
if ($CloudSqlInstance) {
    $ExtraArgs += "--add-cloudsql-instances=$CloudSqlInstance"
}

gcloud run deploy jobaresure-backend `
    --image=$BackendImage `
    --platform=managed `
    --region=$Region `
    --allow-unauthenticated `
    --set-env-vars="$SpringEnv" `
    --memory=2Gi `
    --cpu=2 `
    --timeout=300 `
    --project=$ProjectId `
    $ExtraArgs
Assert-Success "Spring Boot backend deploy failed"

$BackendServiceUrl = (gcloud run services describe jobaresure-backend --region=$Region --format='value(status.url)' --project=$ProjectId 2>$null).Trim()
Assert-Success "Could not read Spring Boot backend URL"
Write-Host "[OK] Spring Boot Backend deployed at: $BackendServiceUrl" -ForegroundColor Green

# 5. Frontend
Write-Host "`n--> Step 5: Building & Deploying Frontend..." -ForegroundColor Yellow
$FrontendImage = "$RegistryUrl/frontend:latest"
docker build -t $FrontendImage ./frontend
Assert-Success "Frontend docker build failed"
docker push $FrontendImage
Assert-Success "Frontend docker push failed"

gcloud run deploy jobaresure-frontend `
    --image=$FrontendImage `
    --platform=managed `
    --region=$Region `
    --allow-unauthenticated `
    --set-env-vars="BACKEND_URL=$BackendServiceUrl,VITE_API_URL=/api/v1" `
    --memory=512Mi `
    --cpu=1 `
    --project=$ProjectId
Assert-Success "Frontend deploy failed"

$FrontendServiceUrl = (gcloud run services describe jobaresure-frontend --region=$Region --format='value(status.url)' --project=$ProjectId 2>$null).Trim()
Assert-Success "Could not read frontend URL"

# 6. Update CORS to allow frontend and custom domains
Write-Host "`n--> Step 6: Updating Backend CORS..." -ForegroundColor Yellow
gcloud run services update jobaresure-backend `
    --update-env-vars="CORS_ALLOWED_ORIGINS=*" `
    --region=$Region `
    --project=$ProjectId --quiet
Assert-Success "CORS update failed"

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host " DEPLOYMENT COMPLETE! All services operational on GCP:" -ForegroundColor Green
Write-Host "----------------------------------------------------------"
Write-Host " Frontend App:        $FrontendServiceUrl" -ForegroundColor Cyan
Write-Host " Spring Boot API:     $BackendServiceUrl" -ForegroundColor Cyan
Write-Host " Spring Boot Swagger: $BackendServiceUrl/swagger-ui.html" -ForegroundColor Cyan
Write-Host " Python AI Service:   $AiServiceUrl" -ForegroundColor Cyan
Write-Host " Python AI Docs:      $AiServiceUrl/api/docs" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green