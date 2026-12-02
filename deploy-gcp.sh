#!/usr/bin/env bash
# ==============================================================================
# JobAreSure - Google Cloud Deployment Script (Cloud Run + Artifact Registry)
# ==============================================================================
set -euo pipefail

# Configurations - override via environment variables or flags
PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || echo "")}"
REGION="${GCP_REGION:-us-central1}"
REPOSITORY="${GCP_REPOSITORY:-jobaresure-repo}"
DB_HOST="${DB_HOST:-}"
CLOUD_SQL_INSTANCE="${CLOUD_SQL_INSTANCE:-}"

if [ -z "$PROJECT_ID" ]; then
  echo "ERROR: GCP project ID not found."
  echo "Please run: gcloud config set project <YOUR_PROJECT_ID>"
  echo "or export GCP_PROJECT_ID=<YOUR_PROJECT_ID>"
  exit 1
fi

echo "=========================================================="
echo " JobAreSure Google Cloud Deployment"
echo " Project:    $PROJECT_ID"
echo " Region:     $REGION"
echo " Repository: $REPOSITORY"
echo "=========================================================="

# 1. Enable required Google Cloud APIs
echo "--> Step 1: Enabling required GCP services..."
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  --project="$PROJECT_ID"

# 2. Create Artifact Registry Docker repository if it doesn't exist
echo "--> Step 2: Ensuring Artifact Registry exists..."
if ! gcloud artifacts repositories describe "$REPOSITORY" --location="$REGION" --project="$PROJECT_ID" >/dev/null 2>&1; then
  echo "Creating repository $REPOSITORY in $REGION..."
  gcloud artifacts repositories create "$REPOSITORY" \
    --repository-format=docker \
    --location="$REGION" \
    --description="Docker repository for JobAreSure microservices" \
    --project="$PROJECT_ID"
else
  echo "Repository $REPOSITORY already exists."
fi

REGISTRY_URL="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY"

# Configure Docker auth
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet

# 3. Build & Deploy Service 1: Python AI Backend
echo "--> Step 3: Building & Deploying Python AI Backend..."
AI_IMAGE="$REGISTRY_URL/ai-backend:latest"
echo "Building $AI_IMAGE..."
docker build -t "$AI_IMAGE" ./backend-python-ai
docker push "$AI_IMAGE"

echo "Deploying Python AI backend to Cloud Run..."
gcloud run deploy jobaresure-ai-backend \
  --image="$AI_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="CORS_ORIGINS=*,PORT=8080" \
  --memory=1Gi \
  --cpu=1 \
  --project="$PROJECT_ID"

AI_SERVICE_URL=$(gcloud run services describe jobaresure-ai-backend --region="$REGION" --format='value(status.url)' --project="$PROJECT_ID")
echo "[OK] Python AI Backend deployed at: $AI_SERVICE_URL"

# 4. Build & Deploy Service 2: Spring Boot Backend
echo "--> Step 4: Building & Deploying Spring Boot Backend..."
BACKEND_IMAGE="$REGISTRY_URL/backend:latest"
echo "Building $BACKEND_IMAGE..."
docker build -t "$BACKEND_IMAGE" ./backend-spring
docker push "$BACKEND_IMAGE"

SPRING_ENV="AI_SERVICE_URL=$AI_SERVICE_URL,CORS_ALLOWED_ORIGINS=*,JPA_DDL_AUTO=update,DB_USERNAME=jobassure_user,DB_PASSWORD=Jobassure@2026Strong"
if [ -n "$DB_HOST" ]; then
  SPRING_ENV="$SPRING_ENV,DB_URL=jdbc:mysql://${DB_HOST}:3306/jobaresure?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC"
fi

CLOUDSQL_ARGS=()
if [ -n "$CLOUD_SQL_INSTANCE" ]; then
  CLOUDSQL_ARGS+=("--add-cloudsql-instances=$CLOUD_SQL_INSTANCE")
fi

echo "Deploying Spring Boot backend to Cloud Run..."
gcloud run deploy jobaresure-backend \
  --image="$BACKEND_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="$SPRING_ENV" \
  --memory=2Gi \
  --cpu=2 \
  --timeout=300 \
  --project="$PROJECT_ID" \
  "${CLOUDSQL_ARGS[@]}"

BACKEND_SERVICE_URL=$(gcloud run services describe jobaresure-backend --region="$REGION" --format='value(status.url)' --project="$PROJECT_ID")
echo "[OK] Spring Boot Backend deployed at: $BACKEND_SERVICE_URL"

# 5. Build & Deploy Service 3: Frontend (React + Nginx)
echo "--> Step 5: Building & Deploying Frontend..."
FRONTEND_IMAGE="$REGISTRY_URL/frontend:latest"
echo "Building $FRONTEND_IMAGE..."
docker build -t "$FRONTEND_IMAGE" ./frontend
docker push "$FRONTEND_IMAGE"

echo "Deploying Frontend to Cloud Run..."
gcloud run deploy jobaresure-frontend \
  --image="$FRONTEND_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="BACKEND_URL=$BACKEND_SERVICE_URL,VITE_API_URL=/api/v1" \
  --memory=512Mi \
  --cpu=1 \
  --project="$PROJECT_ID"

FRONTEND_SERVICE_URL=$(gcloud run services describe jobaresure-frontend --region="$REGION" --format='value(status.url)' --project="$PROJECT_ID")

# 6. Update Backend CORS to allow frontend and custom domains
echo "--> Step 6: Updating Backend CORS..."
gcloud run services update jobaresure-backend \
  --update-env-vars="CORS_ALLOWED_ORIGINS=*" \
  --region="$REGION" \
  --project="$PROJECT_ID" --quiet

echo "=========================================================="
echo " DEPLOYMENT COMPLETE! All services operational on GCP:"
echo "----------------------------------------------------------"
echo " Frontend App:          $FRONTEND_SERVICE_URL"
echo " Spring Boot API:       $BACKEND_SERVICE_URL"
echo " Spring Boot Swagger:   $BACKEND_SERVICE_URL/swagger-ui.html"
echo " Python AI Service:     $AI_SERVICE_URL"
echo " Python AI Docs:        $AI_SERVICE_URL/api/docs"
echo "=========================================================="
