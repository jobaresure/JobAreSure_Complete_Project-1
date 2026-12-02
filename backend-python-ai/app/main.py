from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from .config import settings
from .database.database import engine, Base
from .database import models
from .users.user_routes import router as user_router
from .companies.company_routes import router as company_router
from .jobs.job_routes import router as job_router
from .applications.application_routes import router as application_router
from .resume_ai.resume_routes import router as resume_router
from .admin.admin_routes import router as admin_router

# Create all tables
Base.metadata.create_all(bind=engine)

# Create upload directories
os.makedirs(f"{settings.UPLOAD_DIR}/resumes", exist_ok=True)
os.makedirs(f"{settings.UPLOAD_DIR}/profile_pics", exist_ok=True)
os.makedirs(f"{settings.UPLOAD_DIR}/company_docs", exist_ok=True)

app = FastAPI(
    title="JobAreSure API",
    description="Verified Job Marketplace Platform API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
raw_origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
if "*" in raw_origins or not raw_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=".*",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=raw_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Static file serving for uploads
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Routers
app.include_router(user_router)
app.include_router(company_router)
app.include_router(job_router)
app.include_router(application_router)
app.include_router(resume_router)
app.include_router(admin_router)


@app.get("/")
def root():
    return {
        "message": "JobAreSure API is running",
        "version": "1.0.0",
        "docs": "/api/docs"
    }


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "JobAreSure API"}


# ── Seed Admin User ───────────────────────────────────────────────────────────

from .database.database import SessionLocal
from .database.models import User, UserRole
from .auth.authentication import hash_password


def seed_admin():
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.email == settings.ADMIN_EMAIL).first()
        if not admin:
            admin = User(
                name="JobAreSure Admin",
                email=settings.ADMIN_EMAIL,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role=UserRole.admin,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"[OK] Admin user seeded: {settings.ADMIN_EMAIL}")
        else:
            print(f"[OK] Admin user already exists: {settings.ADMIN_EMAIL}")
    except Exception as e:
        print(f"[FAIL] Admin seed failed: {e}")
    finally:
        db.close()



from contextlib import asynccontextmanager
from .jobs.job_scheduler import start_scheduler, shutdown_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_admin()
    start_scheduler()
    yield
    shutdown_scheduler()


app.router.lifespan_context = lifespan

