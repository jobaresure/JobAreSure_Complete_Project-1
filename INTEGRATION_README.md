# JobAreSure - Integrated Project

This package combines the existing JobAreSure React frontend with the Spring Boot backend supplied separately.

## Structure

- `frontend/` - React + TypeScript + Vite application
- `backend-spring/` - Spring Boot 4 / Java 17 core JobAreSure API
- `backend-python-ai/` - previous FastAPI backend preserved for existing AI/resume modules

## Spring backend

Base URL:
`http://localhost:8080/api/v1`

Swagger:
`http://localhost:8080/swagger-ui.html`

The Spring backend provides:
- JWT authentication and refresh tokens
- Job seeker/company registration
- OTP/email verification
- Job seeker profiles, education, experience and skills
- Organizations and employers
- Jobs and job search
- Applications
- Identity/company verification
- Admin verification flows

## Local development

### Option A: Docker

From the project root:

```bash
docker compose up --build
```

- Frontend: `http://localhost`
- Spring Boot Backend: `http://localhost:8080`
- Spring Boot Swagger: `http://localhost:8080/swagger-ui.html`
- Python AI Backend: `http://localhost:8000`
- Python AI Swagger / Docs: `http://localhost:8000/api/docs`

### Option B: Run separately

1. Start MySQL 8.x and create database `jobaresure`.
2. Start Spring Boot from `backend-spring`:

```bash
gradlew.bat bootRun
```

3. Start Python AI backend from `backend-python-ai`:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

4. Start frontend:

```bash
cd frontend
npm install
npm run dev
```

Frontend development API:
`http://localhost:8080/api/v1` (automatically proxied via Vite dev server)

## Google Cloud Deployment

The entire architecture is decoupled from localhost and ready for deployment to **Google Cloud Run** using Docker images.

See the complete step-by-step guide in [GCP_DEPLOYMENT_GUIDE.md](file:///d:/Hameed/Project/JobAreSure_Complete_Project-1/GCP_DEPLOYMENT_GUIDE.md).

### One-Click Deploy:
- On Linux/macOS/Cloud Shell: `./deploy-gcp.sh`
- On Windows (PowerShell): `.\deploy-gcp.ps1 -ProjectId "<YOUR_GCP_PROJECT_ID>"`

## Important integration note

The existing frontend also contains Resume AI and recruiter-AI screens/services. The supplied Spring backend does not yet implement those `/resume/*`, `/jobs/ai-*`, and related AI endpoints. The original FastAPI backend has been preserved under `backend-python-ai` so those modules are not lost.

The next integration phase should move the required Resume AI/AI job-agent endpoints into Spring Boot (or deliberately run the Python service separately behind an API gateway).
