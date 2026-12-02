from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from ..database.database import get_db
from ..database.models import Job, Company, User, JobStatus, EmploymentType, VerificationStatus
from ..auth.authentication import get_current_user, get_current_company, get_current_admin
from ..config import settings

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])

# ── Schemas ────────────────────────────────────────────────────────────────────

class JobCreate(BaseModel):
    title: str
    category: str
    sub_category: Optional[str] = None
    description: str
    requirements: Optional[str] = None
    skills: Optional[List[str]] = []
    experience_min: Optional[float] = 0
    experience_max: Optional[float] = 0
    salary_min: Optional[int] = 0
    salary_max: Optional[int] = 0
    location: Optional[str] = None
    employment_type: Optional[str] = "full_time"


class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_min: Optional[float] = None
    experience_max: Optional[float] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/")
def list_jobs(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    salary_min: Optional[int] = Query(None),
    salary_max: Optional[int] = Query(None),
    experience_max: Optional[float] = Query(None),
    employment_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    offset: Optional[int] = Query(None, ge=0),
    db: Session = Depends(get_db)
):
    q = db.query(Job).filter(Job.status == JobStatus.active)
    if search:
        q = q.filter(
            Job.title.ilike(f"%{search}%") |
            Job.description.ilike(f"%{search}%") |
            Job.category.ilike(f"%{search}%")
        )
    if category:
        q = q.filter(Job.category.ilike(f"%{category}%"))
    if location:
        q = q.filter(Job.location.ilike(f"%{location}%"))
    if salary_min is not None:
        q = q.filter(Job.salary_max >= salary_min)
    if salary_max is not None:
        q = q.filter(Job.salary_min <= salary_max)
    if experience_max is not None:
        q = q.filter(Job.experience_min <= experience_max)
    if employment_type:
        q = q.filter(Job.employment_type == employment_type)

    total = q.count()
    actual_offset = offset if offset is not None else (page - 1) * size
    jobs = q.order_by(Job.posted_at.desc()).offset(actual_offset).limit(size).all()
    return {
        "total": total,
        "page": page,
        "size": size,
        "jobs": [_job_full(j) for j in jobs]
    }


@router.get("/recommended")
def get_recommended(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user_skills = set(s.lower() for s in (current_user.skills or []))
    all_jobs = db.query(Job).filter(Job.status == JobStatus.active).limit(100).all()
    scored = []
    for j in all_jobs:
        job_skills = set(s.lower() for s in (j.skills or []))
        skill_score = len(user_skills & job_skills) * 40 / max(len(job_skills), 1)
        loc_score = 30 if (current_user.location and j.location and
                           current_user.location.lower() in j.location.lower()) else 0
        exp = current_user.experience_years or 0
        exp_score = 20 if j.experience_min <= exp <= max(j.experience_max, j.experience_min + 2) else 0
        edu_score = 10 if current_user.education else 0
        total = skill_score + loc_score + exp_score + edu_score
        scored.append((total, j))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [_job_full(j) for _, j in scored[:10]]


@router.get("/company/mine")
def get_company_jobs(db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    jobs = db.query(Job).filter(Job.company_id == current_company.id).order_by(Job.posted_at.desc()).all()
    return [_job_full(j) for j in jobs]


@router.get("/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = None
    if job_id.isdigit():
        job = db.query(Job).filter(Job.id == int(job_id)).first()
    if not job:
        job = db.query(Job).filter(Job.external_job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.views = (job.views or 0) + 1
    db.commit()
    return _job_full(job)


@router.post("/", status_code=201)
def create_job(data: JobCreate, db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    if current_company.verification_status != VerificationStatus.approved:
        raise HTTPException(status_code=403, detail="Company must be verified to post jobs")
    existing_dup = db.query(Job).filter(
        Job.company_id == current_company.id,
        Job.title.ilike(data.title.strip())
    ).first()
    if existing_dup:
        raise HTTPException(status_code=400, detail="DUPLICATE_JOB: This exact job has already been posted.")

    try:
        emp_type = EmploymentType(data.employment_type) if data.employment_type else EmploymentType.full_time
    except ValueError:
        emp_type = EmploymentType.full_time

    job = Job(
        company_id=current_company.id,
        title=data.title,
        category=data.category,
        sub_category=data.sub_category,
        description=data.description,
        requirements=data.requirements,
        skills=data.skills or [],
        experience_min=data.experience_min or 0,
        experience_max=data.experience_max or 0,
        salary_min=data.salary_min or 0,
        salary_max=data.salary_max or 0,
        location=data.location,
        employment_type=emp_type,
        status=JobStatus.pending,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return _job_full(job)


@router.put("/{job_id}")
def update_job(job_id: int, data: JobUpdate, db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == current_company.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    for field, value in data.dict(exclude_none=True).items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    return _job_full(job)


@router.delete("/{job_id}")
def delete_job(job_id: int, db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == current_company.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = JobStatus.closed
    db.commit()
    return {"message": "Job closed successfully"}


# ── AI Job Posting Endpoints ──────────────────────────────────────────────────

class AIGenerateRequest(BaseModel):
    prompt: str


class AIAuditRequest(BaseModel):
    title: str
    description: str
    requirements: Optional[str] = None
    skills: Optional[List[str]] = []
    experience_min: Optional[float] = 0
    experience_max: Optional[float] = 0
    salary_min: Optional[int] = 0
    salary_max: Optional[int] = 0
    location: Optional[str] = None
    employment_type: Optional[str] = "full_time"


@router.post("/ai-generate")
def ai_generate_job(data: AIGenerateRequest, current_company: Company = Depends(get_current_company)):
    if not data.prompt or not data.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt is required")
    from .ai_job_posting import generate_structured_job_from_prompt as generate_job_from_prompt
    result = generate_job_from_prompt(data.prompt)
    return result


@router.post("/ai-audit")
def ai_audit_job(data: AIAuditRequest, current_company: Company = Depends(get_current_company)):
    from .ai_job_posting import audit_job_quality
    audit = audit_job_quality(data.dict())
    return audit


# ── Helper ────────────────────────────────────────────────────────────────────

def _job_full(job: Job) -> dict:
    return {
        "id": job.id,
        "title": job.title,
        "category": job.category,
        "sub_category": job.sub_category,
        "description": job.description,
        "requirements": job.requirements,
        "skills": job.skills or [],
        "experience_min": job.experience_min,
        "experience_max": job.experience_max,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "location": job.location,
        "employment_type": job.employment_type.value if hasattr(job.employment_type, "value") else str(job.employment_type or "full_time"),
        "status": job.status.value if hasattr(job.status, "value") else str(job.status or "pending"),
        "views": job.views or 0,
        "applications_count": len(job.applications) if job.applications else 0,
        "source_type": getattr(job, "source_type", "RECRUITER") or "RECRUITER",
        "source_name": getattr(job, "source_name", "JobAreSure Direct") or "JobAreSure Direct",
        "source_url": getattr(job, "source_url", None),
        "external_job_id": getattr(job, "external_job_id", None),
        "verification_status": getattr(job, "verification_status", "APPROVED") or "APPROVED",
        "risk_status": getattr(job, "risk_status", "SAFE") or "SAFE",
        "risk_signals": getattr(job, "risk_signals", []) or [],
        "quality_score": getattr(job, "quality_score", 100) or 100,
        "company": {
            "id": job.company.id,
            "name": job.company.company_name,
            "industry": job.company.industry,
            "logo": job.company.logo,
            "verified": getattr(job.company, "verification_status", None) == VerificationStatus.approved if job.company else False,
        } if job.company else None,
        "posted_at": str(job.posted_at) if job.posted_at else None,
    }

