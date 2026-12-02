# JobAreSure - Google Cloud Deployment Guide

This guide details how to build, test, and deploy the entire **JobAreSure** ecosystem to **Google Cloud** using Docker container images and **Google Cloud Run**, while maintaining seamless local development and testing.

---

## Architecture Overview

```
                      ┌──────────────────────────────────────────────┐
                      │              USER BROWSER / CLIENT           │
                      └──────────────────────┬───────────────────────┘
                                             │
                       HTTPS Request         │ (e.g. /api/v1/auth/login)
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │    Service 1: jobaresure-frontend (Nginx)     │
                      │     - Serves React SPA static assets         │
                      │     - Proxies /api/ to Spring Boot Backend    │
                      └──────────────────────┬───────────────────────┘
                                             │
                       Internal or HTTPS     │ (Proxy Pass / Direct)
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │   Service 2: jobaresure-backend (Spring Boot) │
                      │     - Port: $PORT (auto-configured: 8080)    │
                      │     - Auth, Users, Jobs, Orgs, Verification  │
                      └──────────────┬───────────────────┬───────────┘
                                     │                   │
                JDBC (MySQL)         │                   │ HTTP (AI_SERVICE_URL)
                                     ▼                   ▼
                      ┌──────────────────────┐   ┌────────────────────────────────┐
                      │ Google Cloud SQL     │   │ Service 3: jobaresure-ai       │
                      │ (or MySQL container) │   │ (Python FastAPI Service)       │
                      └──────────────────────┘   │ - Port: $PORT (auto: 8080/8000)│
                                                 │ - Resume AI & Job Discovery    │
                                                 └────────────────────────────────┘
```

### Decoupling Mechanism (Localhost vs Cloud)

| Component | Local Development (`localhost`) | Local Docker Compose | Google Cloud Run Deployment |
| :--- | :--- | :--- | :--- |
| **Frontend** | Runs on `http://localhost:5173`. Vite dev proxy routes `/api` to `127.0.0.1:8080`. | Runs on `http://localhost:80`. Nginx routes `/api/` to `http://backend:8080/api/`. | Nginx runs on `$PORT` (8080) and forwards `/api/` to `BACKEND_URL` with SSL support (`proxy_ssl_server_name on`). |
| **Spring Boot Backend** | Listens on `http://localhost:8080`. Calls Python AI on `http://localhost:8000`. | Listens on port `8080`. Calls Python AI on `http://ai-backend:8000`. | Listens on Cloud Run's `$PORT`. Calls Python AI via `AI_SERVICE_URL=https://<ai-service-url>`. |
| **Python AI Backend** | Listens on `http://localhost:8000`. | Listens on port `8000`. | Listens on Cloud Run's `$PORT` (8080). |
| **CORS** | Configured for `localhost:5173`, `3000`, `80`. | Configured for `localhost` and `127.0.0.1`. | Automatically matches your Cloud Run frontend domain or wildcards via `setAllowedOriginPatterns`. |

---

## 1. Quick Start: Local Testing

### Option A: Local Docker Compose (Full Stack)

To run the complete stack locally using container images:

```bash
docker compose up --build
```

Access points:
- **Frontend App**: `http://localhost`
- **Spring Boot API**: `http://localhost:8080/api/v1`
- **Spring Boot Swagger Docs**: `http://localhost:8080/swagger-ui.html`
- **Python AI API**: `http://localhost:8000/api/health`
- **Python AI Swagger Docs**: `http://localhost:8000/api/docs`

---

## 2. Deploying to Google Cloud

### Prerequisites

1. Install the [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install).
2. Authenticate and configure your GCP project:
   ```bash
   gcloud auth login
   gcloud config set project <YOUR_GCP_PROJECT_ID>
   ```
3. Ensure Docker is running on your machine.

---

### Automated One-Click Deployment

We provide ready-to-run deployment scripts for Windows, Linux, and macOS:

#### On Linux / macOS / Cloud Shell:
```bash
chmod +x deploy-gcp.sh
./deploy-gcp.sh
```

#### On Windows (PowerShell):
```powershell
.\deploy-gcp.ps1 -ProjectId "<YOUR_GCP_PROJECT_ID>" -Region "us-central1"
```

The script will automatically:
1. Enable all required GCP APIs (`run`, `artifactregistry`, `cloudbuild`, `sqladmin`, `secretmanager`).
2. Create an **Artifact Registry** Docker repository (`jobaresure-repo`).
3. Build and push the **Python AI backend**, **Spring Boot backend**, and **Frontend** images.
4. Deploy all three services to **Google Cloud Run**.
5. Wire their inter-service URLs and lock down CORS security.

---

## 3. Step-by-Step Manual Deployment (CLI)

If you prefer deploying step-by-step or integrating into CI/CD (GitHub Actions, GitLab CI, Cloud Build):

### Step 1: Set Variables & Enable APIs

```bash
PROJECT_ID="<YOUR_PROJECT_ID>"
REGION="us-central1"
REPOSITORY="jobaresure-repo"

gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  --project="$PROJECT_ID"
```

### Step 2: Create Artifact Registry Repository

```bash
gcloud artifacts repositories create $REPOSITORY \
  --repository-format=docker \
  --location=$REGION \
  --description="JobAreSure Docker repository" \
  --project="$PROJECT_ID"

gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
```

### Step 3: Build & Deploy Python AI Service

```bash
AI_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/ai-backend:latest"

docker build -t "$AI_IMAGE" ./backend-python-ai
docker push "$AI_IMAGE"

gcloud run deploy jobaresure-ai-backend \
  --image="$AI_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="CORS_ORIGINS=*,PORT=8080" \
  --memory=1Gi \
  --cpu=1 \
  --project="$PROJECT_ID"

# Capture the service URL:
AI_SERVICE_URL=$(gcloud run services describe jobaresure-ai-backend --region="$REGION" --format='value(status.url)')
echo "AI Service URL: $AI_SERVICE_URL"
```

### Step 4: Build & Deploy Spring Boot Backend

```bash
BACKEND_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/backend:latest"

docker build -t "$BACKEND_IMAGE" ./backend-spring
docker push "$BACKEND_IMAGE"

gcloud run deploy jobaresure-backend \
  --image="$BACKEND_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="AI_SERVICE_URL=$AI_SERVICE_URL,CORS_ALLOWED_ORIGINS=*,JPA_DDL_AUTO=update" \
  --memory=2Gi \
  --cpu=2 \
  --timeout=300 \
  --project="$PROJECT_ID"

# Capture the backend service URL:
BACKEND_SERVICE_URL=$(gcloud run services describe jobaresure-backend --region="$REGION" --format='value(status.url)')
echo "Backend Service URL: $BACKEND_SERVICE_URL"
```

### Step 5: Build & Deploy Frontend (React + Nginx)

```bash
FRONTEND_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/frontend:latest"

docker build -t "$FRONTEND_IMAGE" ./frontend
docker push "$FRONTEND_IMAGE"

gcloud run deploy jobaresure-frontend \
  --image="$FRONTEND_IMAGE" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --set-env-vars="BACKEND_URL=$BACKEND_SERVICE_URL,VITE_API_URL=/api/v1" \
  --memory=512Mi \
  --cpu=1 \
  --project="$PROJECT_ID"

FRONTEND_SERVICE_URL=$(gcloud run services describe jobaresure-frontend --region="$REGION" --format='value(status.url)')
echo "Frontend URL: $FRONTEND_SERVICE_URL"
```

### Step 6: Restrict CORS on Spring Boot

```bash
gcloud run services update jobaresure-backend \
  --update-env-vars="CORS_ALLOWED_ORIGINS=$FRONTEND_SERVICE_URL" \
  --region="$REGION" \
  --project="$PROJECT_ID"
```

---

## 4. Production Database Configuration (Cloud SQL)

For production environments, connect Spring Boot to a managed **Google Cloud SQL for MySQL** instance.

### Create Cloud SQL MySQL Instance:

```bash
gcloud sql instances create jobaresure-mysql \
  --database-version=MYSQL_8_0 \
  --tier=db-custom-2-7680 \
  --region="$REGION" \
  --root-password="<ROOT_PASSWORD>"

# Create database and user
gcloud sql databases create jobaresure --instance=jobaresure-mysql
gcloud sql users create jobassure_user --instance=jobaresure-mysql --password="Jobassure@2026Strong"
```

### Connect Cloud Run to Cloud SQL:

Attach the Cloud SQL connection to the Spring Boot Cloud Run service:

```bash
INSTANCE_CONNECTION_NAME=$(gcloud sql instances describe jobaresure-mysql --format='value(connectionName)')

gcloud run services update jobaresure-backend \
  --add-cloudsql-instances="$INSTANCE_CONNECTION_NAME" \
  --update-env-vars="DB_URL=jdbc:mysql:///$jobaresure?cloudSqlInstance=$INSTANCE_CONNECTION_NAME&socketFactory=com.google.cloud.sql.mysql.SocketFactory&useSSL=false,DB_USERNAME=jobassure_user,DB_PASSWORD=Jobassure@2026Strong" \
  --region="$REGION"
```

---

## 5. Environment Variables Reference

### Spring Boot Backend (`jobaresure-backend`)

| Variable | Description | Local / Docker Compose | Google Cloud Run |
| :--- | :--- | :--- | :--- |
| `PORT` | Container listening port | `8080` | Assigned automatically by Cloud Run |
| `DB_URL` | JDBC database connection string | `jdbc:mysql://mysql:3306/jobaresure` | Cloud SQL JDBC string or external DB |
| `DB_USERNAME` | Database username | `jobassure_user` | `jobassure_user` |
| `DB_PASSWORD` | Database password | `Jobassure@2026Strong` | `Jobassure@2026Strong` |
| `AI_SERVICE_URL` | Python AI service endpoint | `http://ai-backend:8000` | `https://jobaresure-ai-backend-...run.app` |
| `CORS_ALLOWED_ORIGINS` | Allowed origins for web clients | `http://localhost:5173,http://localhost` | Frontend Cloud Run URL or custom domain |
| `JWT_SECRET` | 256-bit secret key for signing tokens | development secret | Strong random string (stored in Secret Manager) |
| `JPA_DDL_AUTO` | Hibernate schema behavior | `update` | `update` or `validate` |
| `OPENAPI_SERVER_URL` | Swagger base server URL | `""` (auto-detects current host) | `""` (auto-detects cloud URL) |

### Frontend (`jobaresure-frontend`)

| Variable | Description | Local / Docker Compose | Google Cloud Run |
| :--- | :--- | :--- | :--- |
| `PORT` | Web server port | `80` | Assigned automatically by Cloud Run (`8080`) |
| `BACKEND_URL` | Upstream Spring Boot backend | `http://backend:8080` | `https://jobaresure-backend-...run.app` |
| `VITE_API_URL` | API base path used by browser | `/api/v1` | `/api/v1` (or direct backend URL) |

### Python AI Backend (`jobaresure-ai-backend`)

| Variable | Description | Local / Docker Compose | Google Cloud Run |
| :--- | :--- | :--- | :--- |
| `PORT` | FastAPI listening port | `8000` | Assigned automatically by Cloud Run (`8080`) |
| `DATABASE_URL` | SQLite / PostgreSQL DB | `sqlite:///./jobaresure.db` | PostgreSQL or Cloud SQL connection string |
| `SECRET_KEY` | JWT Secret Key | development secret | Strong random string |
| `CORS_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://localhost` | Frontend URL or `*` |
| `UPLOAD_DIR` | Directory for file uploads | `./uploads` | `./uploads` (or GCS bucket mount) |

---

## 6. Verification & Health Checks

After deployment, verify that all three services are responding:

1. **Frontend App**:
   ```bash
   curl -I "$FRONTEND_SERVICE_URL"
   # Expected: HTTP/2 200 OK
   ```

2. **Spring Boot Backend Health**:
   ```bash
   curl -I "$BACKEND_SERVICE_URL/swagger-ui.html"
   # Expected: HTTP/2 200 OK or 302 Found
   ```

3. **Python AI Health**:
   ```bash
   curl "$AI_SERVICE_URL/api/health"
   # Expected: {"status":"healthy","service":"JobAreSure API"}
   ```

4. **Inter-Service Connectivity Check**:
   Open `$FRONTEND_SERVICE_URL` in your browser. Open Developer Tools (F12) -> Network tab. Login or register a test user. Verify that API calls to `/api/v1/...` return HTTP 200 without any CORS or localhost errors!
