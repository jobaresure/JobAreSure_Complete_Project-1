from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import os, shutil, json
from ..database.database import get_db
from ..database.models import User, Job, Application, SavedJob, UserRole
from ..auth.authentication import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_seeker
)
from ..config import settings

router = APIRouter(prefix="/api/users", tags=["Users"])

# ── Schemas ────────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    password: str
    location: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[List[str]] = []
    experience_years: Optional[float] = 0
    preferred_sector: Optional[str] = None
    expected_salary: Optional[int] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_years: Optional[float] = None
    preferred_sector: Optional[str] = None
    expected_salary: Optional[int] = None


def calculate_profile_completion(user: User) -> float:
    fields = [
        user.name, user.email, user.phone, user.location,
        user.age, user.gender, user.education,
        user.skills and len(user.skills) > 0,
        user.experience_years is not None,
        user.preferred_sector, user.expected_salary,
        user.resume_path
    ]
    filled = sum(1 for f in fields if f)
    return round((filled / len(fields)) * 100, 1)


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
def register_user(data: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=data.name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=UserRole.seeker,
        location=data.location,
        age=data.age,
        gender=data.gender,
        education=data.education,
        skills=data.skills or [],
        experience_years=data.experience_years or 0,
        preferred_sector=data.preferred_sector,
        expected_salary=data.expected_salary,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    user.profile_complete = calculate_profile_completion(user)
    db.commit()
    token = create_access_token({"sub": str(user.id), "role": user.role.value, "name": user.name})
    return {"access_token": token, "token_type": "bearer", "user": _user_dict(user)}


@router.post("/login")
def login_user(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="Account has been blocked. Contact admin.")
    token = create_access_token({"sub": str(user.id), "role": user.role.value, "name": user.name})
    return {"access_token": token, "token_type": "bearer", "user": _user_dict(user)}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _user_dict(current_user)


@router.put("/profile")
def update_profile(data: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    for field, value in data.dict(exclude_none=True).items():
        setattr(current_user, field, value)
    current_user.profile_complete = calculate_profile_completion(current_user)
    db.commit()
    db.refresh(current_user)
    return _user_dict(current_user)


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    saved = db.query(SavedJob).filter(SavedJob.user_id == current_user.id).count()
    # Recommended jobs: simple keyword match on skills
    user_skills = set(s.lower() for s in (current_user.skills or []))
    all_active_jobs = db.query(Job).filter(Job.status == "active").limit(50).all()
    scored = []
    for j in all_active_jobs:
        job_skills = set(s.lower() for s in (j.skills or []))
        overlap = len(user_skills & job_skills)
        loc_match = 1 if current_user.location and j.location and current_user.location.lower() in j.location.lower() else 0
        exp_match = 1 if j.experience_min <= (current_user.experience_years or 0) <= (j.experience_max + 1) else 0
        score = overlap * 2 + loc_match * 3 + exp_match * 2
        scored.append((score, j))
    scored.sort(key=lambda x: x[0], reverse=True)
    recommended = [_job_summary(j) for _, j in scored[:6]]

    return {
        "profile_complete": current_user.profile_complete or 0,
        "total_applications": len(apps),
        "shortlisted": sum(1 for a in apps if a.status.value == "shortlisted"),
        "saved_jobs": saved,
        "recommended_jobs": recommended,
        "recent_applications": [_app_dict(a) for a in apps[-5:]],
    }


@router.get("/applications")
def get_my_applications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    return [_app_dict(a) for a in apps]


@router.get("/saved-jobs")
def get_saved_jobs(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    saved = db.query(SavedJob).filter(SavedJob.user_id == current_user.id).all()
    return [_job_summary(s.job) for s in saved if s.job]


@router.post("/save-job/{job_id}")
def toggle_save_job(job_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = db.query(SavedJob).filter(
        SavedJob.user_id == current_user.id, SavedJob.job_id == job_id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"saved": False, "message": "Job removed from saved"}
    saved = SavedJob(user_id=current_user.id, job_id=job_id)
    db.add(saved)
    db.commit()
    return {"saved": True, "message": "Job saved successfully"}


@router.post("/upload-profile-pic")
async def upload_profile_pic(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    os.makedirs(f"{settings.UPLOAD_DIR}/profile_pics", exist_ok=True)
    ext = file.filename.split(".")[-1]
    filename = f"user_{current_user.id}_pic.{ext}"
    path = f"{settings.UPLOAD_DIR}/profile_pics/{filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    current_user.profile_pic = path
    db.commit()
    return {"profile_pic": path}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _user_dict(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role.value if user.role else "seeker",
        "location": user.location,
        "age": user.age,
        "gender": user.gender,
        "education": user.education,
        "skills": user.skills or [],
        "experience_years": user.experience_years,
        "preferred_sector": user.preferred_sector,
        "expected_salary": user.expected_salary,
        "profile_pic": user.profile_pic,
        "profile_complete": user.profile_complete or 0,
        "is_active": user.is_active,
        "created_at": str(user.created_at) if user.created_at else None,
    }


def _job_summary(job: Job) -> dict:
    return {
        "id": job.id,
        "title": job.title,
        "category": job.category,
        "location": job.location,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "experience_min": job.experience_min,
        "experience_max": job.experience_max,
        "employment_type": job.employment_type.value if job.employment_type else None,
        "skills": job.skills or [],
        "company_name": job.company.company_name if job.company else None,
        "company_verified": job.company.verification_status.value == "approved" if job.company else False,
        "posted_at": str(job.posted_at) if job.posted_at else None,
    }


def _app_dict(app: Application) -> dict:
    return {
        "id": app.id,
        "job_id": app.job_id,
        "job_title": app.job.title if app.job else None,
        "company_name": app.job.company.company_name if app.job and app.job.company else None,
        "status": app.status.value if app.status else None,
        "applied_at": str(app.applied_at) if app.applied_at else None,
    }
