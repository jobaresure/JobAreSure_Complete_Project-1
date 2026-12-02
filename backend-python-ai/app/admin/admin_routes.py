from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from ..database.database import get_db
from ..database.models import (
    User, Company, Job, Application, Resume,
    UserRole, VerificationStatus, JobStatus
)
from ..auth.authentication import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


class VerifyCompany(BaseModel):
    status: str  # approved / rejected
    rejection_reason: Optional[str] = None


class JobAction(BaseModel):
    status: str  # active / rejected
    rejection_reason: Optional[str] = None


# ── Dashboard ─────────────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    total_users = db.query(User).filter(User.role == UserRole.seeker).count()
    total_companies = db.query(Company).count()
    pending_companies = db.query(Company).filter(Company.verification_status == VerificationStatus.pending).count()
    verified_companies = db.query(Company).filter(Company.verification_status == VerificationStatus.approved).count()
    total_jobs = db.query(Job).count()
    active_jobs = db.query(Job).filter(Job.status == JobStatus.active).count()
    pending_jobs = db.query(Job).filter(Job.status == JobStatus.pending).count()
    total_applications = db.query(Application).count()

    return {
        "total_users": total_users,
        "total_companies": total_companies,
        "pending_companies": pending_companies,
        "verified_companies": verified_companies,
        "total_jobs": total_jobs,
        "active_jobs": active_jobs,
        "pending_jobs": pending_jobs,
        "total_applications": total_applications,
        "recent_companies": [_company_summary(c) for c in
                             db.query(Company).order_by(Company.created_at.desc()).limit(5).all()],
        "recent_jobs": [_job_summary(j) for j in
                        db.query(Job).order_by(Job.posted_at.desc()).limit(5).all()],
    }


# ── Company Verification ──────────────────────────────────────────────────────

@router.get("/companies")
def list_companies(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    q = db.query(Company)
    if status:
        try:
            q = q.filter(Company.verification_status == VerificationStatus(status))
        except ValueError:
            pass
    total = q.count()
    companies = q.order_by(Company.created_at.desc()).offset((page - 1) * size).limit(size).all()
    return {"total": total, "companies": [_company_full(c) for c in companies]}


@router.get("/companies/{company_id}")
def get_company(company_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return _company_full(company)


@router.put("/companies/{company_id}/verify")
def verify_company(
    company_id: int,
    data: VerifyCompany,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    try:
        company.verification_status = VerificationStatus(data.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")
    if data.status == "approved":
        company.verified_at = datetime.utcnow()
    if data.rejection_reason:
        company.rejection_reason = data.rejection_reason
    db.commit()
    return _company_full(company)


@router.put("/companies/{company_id}/block")
def block_company(company_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    company.is_blocked = not company.is_blocked
    db.commit()
    return {"blocked": company.is_blocked, "company_id": company_id}


# ── Job Management ────────────────────────────────────────────────────────────

@router.get("/jobs")
def list_jobs(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    q = db.query(Job)
    if status:
        try:
            q = q.filter(Job.status == JobStatus(status))
        except ValueError:
            pass
    total = q.count()
    jobs = q.order_by(Job.posted_at.desc()).offset((page - 1) * size).limit(size).all()
    return {"total": total, "jobs": [_job_full(j) for j in jobs]}


@router.put("/jobs/{job_id}/approve")
def approve_job(
    job_id: int,
    data: JobAction,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    try:
        job.status = JobStatus(data.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")
    if data.rejection_reason:
        job.rejection_reason = data.rejection_reason
    db.commit()
    return _job_full(job)


@router.delete("/jobs/{job_id}")
def remove_job(job_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = JobStatus.rejected
    db.commit()
    return {"message": "Job removed"}


# ── User Management ───────────────────────────────────────────────────────────

@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    size: int = Query(20),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    q = db.query(User).filter(User.role == UserRole.seeker)
    if search:
        q = q.filter(User.name.ilike(f"%{search}%") | User.email.ilike(f"%{search}%"))
    total = q.count()
    users = q.order_by(User.created_at.desc()).offset((page - 1) * size).limit(size).all()
    return {"total": total, "users": [_user_summary(u) for u in users]}


@router.put("/users/{user_id}/block")
def block_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_blocked = not user.is_blocked
    db.commit()
    return {"blocked": user.is_blocked, "user_id": user_id}


# ── External AI Job Discovery Agent & Moderation ───────────────────────────────

@router.post("/job-agent/run")
def trigger_job_agent_scan(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..jobs.job_discovery_agent import run_external_job_discovery_scan as run_job_discovery_scan
    scan_report = run_job_discovery_scan(db, trigger_type="MANUAL")
    return {
        "message": "External AI Job Discovery Scan completed successfully",
        "scan_report": scan_report
    }


@router.get("/job-agent/status")
def get_job_agent_status(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..jobs.job_scheduler import get_scheduler_status
    return get_scheduler_status(db)


@router.get("/job-agent/history")
def list_job_scan_history(limit: int = Query(20, ge=1, le=100), db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..database.models import JobScanRun
    runs = db.query(JobScanRun).order_by(JobScanRun.id.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "trigger_type": r.trigger_type,
            "sources_scanned": r.sources_scanned,
            "total_discovered": r.total_discovered,
            "new_jobs": r.new_jobs,
            "duplicates_skipped": r.duplicates_skipped,
            "auto_published": r.auto_published,
            "pending_admin_review": r.pending_admin_review,
            "rejected_high_risk": r.rejected_high_risk,
            "error_count": r.error_count,
            "status": r.status,
            "start_time": str(r.start_time) if r.start_time else None,
            "end_time": str(r.end_time) if r.end_time else None,
        }
        for r in runs
    ]



@router.get("/job-agent/pending")
def list_pending_discovered_jobs(
    page: int = Query(1, ge=1),
    size: int = Query(20),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    q = db.query(Job).filter(Job.status == JobStatus.pending)
    total = q.count()
    jobs = q.order_by(Job.posted_at.desc()).offset((page - 1) * size).limit(size).all()
    return {
        "total": total,
        "jobs": [_job_full(j) for j in jobs]
    }


@router.put("/job-agent/approve/{job_id}")
def approve_pending_job(job_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = JobStatus.active
    job.verification_status = "APPROVED"
    db.commit()
    db.refresh(job)
    return {"message": "Job approved and published", "job": _job_full(job)}


@router.put("/job-agent/reject/{job_id}")
def reject_pending_job(job_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = JobStatus.rejected
    job.verification_status = "REJECTED"
    db.commit()
    db.refresh(job)
    return {"message": "Job rejected", "job": _job_full(job)}


# ── Job Source Management ──────────────────────────────────────────────────────

class JobSourceCreate(BaseModel):
    name: str
    source_type: str = "API"
    base_url: str
    enabled: bool = True
    policy: str = "AUTO_PUBLISH_ALLOWED"
    attribution_name: Optional[str] = None
    attribution_url: Optional[str] = None
    scan_interval_minutes: int = 60


@router.get("/job-agent/sources")
def list_job_sources(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..database.models import JobSource
    sources = db.query(JobSource).order_by(JobSource.id.asc()).all()
    return [
        {
            "id": s.id,
            "name": s.name,
            "source_type": s.source_type,
            "base_url": s.base_url,
            "enabled": s.enabled,
            "policy": getattr(s, "policy", "AUTO_PUBLISH_ALLOWED"),
            "attribution_name": getattr(s, "attribution_name", s.name),
            "attribution_url": getattr(s, "attribution_url", s.base_url),
            "last_scanned_at": str(s.last_scanned_at) if s.last_scanned_at else None,
            "last_success_at": str(s.last_success_at) if getattr(s, "last_success_at", None) else None,
            "last_error_at": str(s.last_error_at) if getattr(s, "last_error_at", None) else None,
            "scan_interval_minutes": s.scan_interval_minutes,
            "status": "HEALTHY" if s.status == "ACTIVE" else "ERROR",
            "last_error": getattr(s, "last_error", s.error_message),
            "error_message": s.error_message,
            "total_jobs_seen": getattr(s, "total_jobs_seen", 0) or 0,
            "total_jobs_published": getattr(s, "total_jobs_published", 0) or 0,
        }
        for s in sources
    ]


@router.post("/job-agent/sources")
def create_job_source(data: JobSourceCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..database.models import JobSource
    source = JobSource(
        name=data.name,
        source_type=data.source_type,
        base_url=data.base_url,
        enabled=data.enabled,
        policy=data.policy,
        attribution_name=data.attribution_name or data.name,
        attribution_url=data.attribution_url or data.base_url,
        scan_interval_minutes=data.scan_interval_minutes,
        status="ACTIVE"
    )
    db.add(source)
    db.commit()
    db.refresh(source)
    return {"message": "Job source added successfully", "source_id": source.id}


class JobSourceUpdate(BaseModel):
    enabled: Optional[bool] = None
    policy: Optional[str] = None
    scan_interval_minutes: Optional[int] = None


@router.put("/job-agent/sources/{source_id}")
def update_job_source(source_id: int, data: JobSourceUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..database.models import JobSource
    source = db.query(JobSource).filter(JobSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Job source not found")
    if data.enabled is not None:
        source.enabled = data.enabled
    if data.policy is not None:
        source.policy = data.policy
    if data.scan_interval_minutes is not None:
        source.scan_interval_minutes = data.scan_interval_minutes
    db.commit()
    return {"message": "Job source updated successfully", "source": {"id": source.id, "enabled": source.enabled, "policy": source.policy}}



@router.delete("/job-agent/sources/{source_id}")
def delete_job_source(source_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from ..database.models import JobSource
    source = db.query(JobSource).filter(JobSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Job source not found")
    db.delete(source)
    db.commit()
    return {"message": "Job source removed"}



# ── AI & Agent Health Diagnostics ─────────────────────────────────────────────

@router.get("/ai/health")
def get_ai_agent_health(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from .ai_health import check_all_ai_health
    return check_all_ai_health(db)


@router.post("/ai/test/{agent_id}")
def run_agent_diagnostic(agent_id: str, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from .ai_health import run_single_agent_test
    result = run_single_agent_test(agent_id, db)
    return result


# ── Audit Logs ────────────────────────────────────────────────────────────────

@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    from ..database.models import AuditLog
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "user_email": log.user_email,
            "role": log.role,
            "action": log.action,
            "resource": log.resource,
            "ip_address": log.ip_address,
            "details": log.details,
            "created_at": str(log.created_at) if log.created_at else None
        }
        for log in logs
    ]



# ── Helpers ───────────────────────────────────────────────────────────────────

def _company_summary(c: Company) -> dict:
    return {
        "id": c.id,
        "company_name": c.company_name,
        "email": c.email,
        "industry": c.industry,
        "verification_status": c.verification_status.value if c.verification_status else "pending",
        "created_at": str(c.created_at) if c.created_at else None,
    }


def _company_full(c: Company) -> dict:
    return {
        **_company_summary(c),
        "phone": c.phone,
        "address": c.address,
        "website": c.website,
        "gst_number": c.gst_number,
        "cin_number": c.cin_number,
        "pan_number": c.pan_number,
        "description": c.description,
        "is_blocked": c.is_blocked,
        "verified_at": str(c.verified_at) if c.verified_at else None,
        "rejection_reason": c.rejection_reason,
        "documents": [
            {"doc_type": d.doc_type, "original_name": d.original_name, "file_path": d.file_path}
            for d in (c.documents or [])
        ],
    }


def _job_summary(j: Job) -> dict:
    return {
        "id": j.id,
        "title": j.title,
        "category": j.category,
        "location": j.location,
        "status": j.status.value if hasattr(j.status, "value") else str(j.status or "pending"),
        "company_name": j.company.company_name if j.company else getattr(j, "source_name", "External Source"),
        "posted_at": str(j.posted_at) if j.posted_at else None,
    }


def _job_full(j: Job) -> dict:
    return {
        **_job_summary(j),
        "description": j.description,
        "skills": j.skills or [],
        "salary_min": j.salary_min,
        "salary_max": j.salary_max,
        "experience_min": j.experience_min,
        "experience_max": j.experience_max,
        "rejection_reason": j.rejection_reason,
        "applications_count": len(j.applications) if j.applications else 0,
        "company_verified": j.company.verification_status.value == "approved" if j.company else False,
        "source_type": getattr(j, "source_type", "RECRUITER") or "RECRUITER",
        "source_name": getattr(j, "source_name", "JobAreSure Direct") or "JobAreSure Direct",
        "source_url": getattr(j, "source_url", None),
        "external_job_id": getattr(j, "external_job_id", None),
        "verification_status": getattr(j, "verification_status", "APPROVED") or "APPROVED",
        "risk_status": getattr(j, "risk_status", "SAFE") or "SAFE",
        "risk_signals": getattr(j, "risk_signals", []) or [],
        "quality_score": getattr(j, "quality_score", 100) or 100,
    }


def _user_summary(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "phone": u.phone,
        "location": u.location,
        "education": u.education,
        "is_blocked": u.is_blocked,
        "profile_complete": u.profile_complete or 0,
        "created_at": str(u.created_at) if u.created_at else None,
    }

