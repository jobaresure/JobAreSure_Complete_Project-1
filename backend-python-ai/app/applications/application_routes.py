from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from ..database.database import get_db
from ..database.models import Application, Job, User, ApplicationStatus, JobStatus
from ..auth.authentication import get_current_user, get_current_company

router = APIRouter(prefix="/api/applications", tags=["Applications"])

# ── Schemas ────────────────────────────────────────────────────────────────────

class ApplicationCreate(BaseModel):
    cover_letter: Optional[str] = None


class StatusUpdate(BaseModel):
    status: str
    note: Optional[str] = None


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/apply/{job_id}", status_code=201)
def apply_for_job(
    job_id: int,
    data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job = db.query(Job).filter(Job.id == job_id, Job.status == JobStatus.active).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or not active")

    existing = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == job_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already applied to this job")

    app = Application(
        user_id=current_user.id,
        job_id=job_id,
        cover_letter=data.cover_letter,
        status=ApplicationStatus.applied
    )
    db.add(app)
    db.commit()
    db.refresh(app)
    return _app_full(app)


@router.get("/mine")
def get_my_applications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    apps = db.query(Application).filter(Application.user_id == current_user.id)\
        .order_by(Application.applied_at.desc()).all()
    return [_app_full(a) for a in apps]


@router.get("/job/{job_id}")
def get_job_applicants(
    job_id: int,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_company=Depends(get_current_company)
):
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == current_company.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    q = db.query(Application).filter(Application.job_id == job_id)
    if status:
        q = q.filter(Application.status == status)
    apps = q.order_by(Application.applied_at.desc()).all()
    return [_app_full(a) for a in apps]


@router.get("/company/all")
def get_all_company_applications(db: Session = Depends(get_db), current_company=Depends(get_current_company)):
    jobs = db.query(Job).filter(Job.company_id == current_company.id).all()
    result = []
    for job in jobs:
        for app in job.applications:
            result.append(_app_full(app))
    return result


@router.put("/{app_id}/status")
def update_application_status(
    app_id: int,
    data: StatusUpdate,
    db: Session = Depends(get_db),
    current_company=Depends(get_current_company)
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    # Verify company owns this job
    if app.job.company_id != current_company.id:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        app.status = ApplicationStatus(data.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {data.status}")

    if data.note:
        app.note = data.note
    db.commit()
    return _app_full(app)


@router.get("/job/{job_id}/matched-candidates")
def get_job_matched_candidates(
    job_id: int,
    db: Session = Depends(get_db),
    current_company=Depends(get_current_company)
):
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == current_company.id).first()
    if not job:
        raise HTTPException(status_code=403, detail="Access denied or job not found")

    apps = db.query(Application).filter(Application.job_id == job_id).all()
    from .candidate_matching import match_candidate_to_job
    from ..database.models import Resume

    job_dict = {
        "title": job.title,
        "description": job.description,
        "skills_required": job.skills or [],
        "experience_years": job.experience_min or 0,
        "location": job.location or ""
    }

    matched_results = []
    for app in apps:
        if not app.user:
            continue
        cand_dict = {
            "name": app.user.name,
            "skills": app.user.skills or [],
            "experience_years": app.user.experience_years or 0,
            "education": app.user.education or "",
            "location": app.user.location or ""
        }
        # Try to find primary candidate resume if available
        res = db.query(Resume).filter(Resume.user_id == app.user.id).order_by(Resume.updated_at.desc()).first()
        res_data = res.content if res else None

        match_analysis = match_candidate_to_job(job_dict, cand_dict, res_data)
        
        full_app = _app_full(app)
        full_app["ai_match"] = match_analysis
        matched_results.append(full_app)

    matched_results.sort(key=lambda x: x["ai_match"]["match_score"], reverse=True)
    return matched_results


# ── Helper ────────────────────────────────────────────────────────────────────

def _app_full(app: Application) -> dict:
    return {
        "id": app.id,
        "status": app.status.value if hasattr(app.status, "value") else str(app.status or "applied"),
        "cover_letter": app.cover_letter,
        "note": app.note,
        "applied_at": str(app.applied_at) if app.applied_at else None,
        "job": {
            "id": app.job.id,
            "title": app.job.title,
            "category": app.job.category,
            "location": app.job.location,
            "salary_min": app.job.salary_min,
            "salary_max": app.job.salary_max,
            "company_name": app.job.company.company_name if app.job.company else None,
            "company_verified": getattr(app.job.company, "verification_status", None) == "approved" if app.job and app.job.company else False,
        } if app.job else None,
        "applicant": {
            "id": app.user.id,
            "name": app.user.name,
            "email": app.user.email,
            "phone": app.user.phone,
            "education": app.user.education,
            "skills": app.user.skills or [],
            "experience_years": app.user.experience_years,
            "location": app.user.location,
            "resume_path": app.user.resume_path,
        } if app.user else None,
    }

