from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import os, shutil
from ..database.database import get_db
from ..database.models import Company, Job, Application, CompanyDocument, VerificationStatus
from ..auth.authentication import hash_password, verify_password, create_access_token, get_current_company
from ..config import settings

router = APIRouter(prefix="/api/companies", tags=["Companies"])

# ── Schemas ────────────────────────────────────────────────────────────────────

class CompanyRegister(BaseModel):
    company_name: str
    email: EmailStr
    phone: Optional[str] = None
    password: str
    address: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    gst_number: Optional[str] = None
    cin_number: Optional[str] = None
    pan_number: Optional[str] = None
    description: Optional[str] = None


class CompanyLogin(BaseModel):
    email: EmailStr
    password: str


class CompanyUpdate(BaseModel):
    company_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
def register_company(data: CompanyRegister, db: Session = Depends(get_db)):
    if db.query(Company).filter(Company.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    company = Company(
        company_name=data.company_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        address=data.address,
        industry=data.industry,
        website=data.website,
        gst_number=data.gst_number,
        cin_number=data.cin_number,
        pan_number=data.pan_number,
        description=data.description,
        verification_status=VerificationStatus.pending,
    )
    db.add(company)
    db.commit()
    db.refresh(company)
    token = create_access_token({"sub": str(company.id), "role": "company", "name": company.company_name})
    return {"access_token": token, "token_type": "bearer", "company": _company_dict(company)}


@router.post("/login")
def login_company(data: CompanyLogin, db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.email == data.email).first()
    if not company or not verify_password(data.password, company.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if company.is_blocked:
        raise HTTPException(status_code=403, detail="Company account has been blocked")
    token = create_access_token({"sub": str(company.id), "role": "company", "name": company.company_name})
    return {"access_token": token, "token_type": "bearer", "company": _company_dict(company)}


@router.get("/me")
def get_me(current_company: Company = Depends(get_current_company)):
    return _company_dict(current_company)


@router.put("/profile")
def update_profile(data: CompanyUpdate, db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    for field, value in data.dict(exclude_none=True).items():
        setattr(current_company, field, value)
    db.commit()
    db.refresh(current_company)
    return _company_dict(current_company)


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    jobs = db.query(Job).filter(Job.company_id == current_company.id).all()
    active_jobs = [j for j in jobs if j.status.value == "active"]
    total_applications = sum(len(j.applications) for j in jobs)
    shortlisted = sum(
        sum(1 for a in j.applications if a.status.value == "shortlisted")
        for j in jobs
    )
    return {
        "total_jobs": len(jobs),
        "active_jobs": len(active_jobs),
        "total_applications": total_applications,
        "shortlisted_candidates": shortlisted,
        "verification_status": current_company.verification_status.value,
        "recent_jobs": [_job_summary(j) for j in jobs[-5:]],
    }


@router.post("/upload-documents")
async def upload_documents(
    doc_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_company: Company = Depends(get_current_company)
):
    os.makedirs(f"{settings.UPLOAD_DIR}/company_docs/{current_company.id}", exist_ok=True)
    ext = file.filename.split(".")[-1]
    filename = f"{doc_type}_{current_company.id}.{ext}"
    path = f"{settings.UPLOAD_DIR}/company_docs/{current_company.id}/{filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Update or create document record
    existing = db.query(CompanyDocument).filter(
        CompanyDocument.company_id == current_company.id,
        CompanyDocument.doc_type == doc_type
    ).first()
    if existing:
        existing.file_path = path
        existing.original_name = file.filename
    else:
        doc = CompanyDocument(
            company_id=current_company.id,
            doc_type=doc_type,
            file_path=path,
            original_name=file.filename
        )
        db.add(doc)
    db.commit()
    return {"message": "Document uploaded successfully", "doc_type": doc_type}


@router.get("/documents")
def get_documents(db: Session = Depends(get_db), current_company: Company = Depends(get_current_company)):
    docs = db.query(CompanyDocument).filter(CompanyDocument.company_id == current_company.id).all()
    return [{"id": d.id, "doc_type": d.doc_type, "original_name": d.original_name, "uploaded_at": str(d.uploaded_at)} for d in docs]


# ── Helpers ───────────────────────────────────────────────────────────────────

def _company_dict(company: Company) -> dict:
    return {
        "id": company.id,
        "company_name": company.company_name,
        "email": company.email,
        "phone": company.phone,
        "address": company.address,
        "industry": company.industry,
        "website": company.website,
        "gst_number": company.gst_number,
        "cin_number": company.cin_number,
        "pan_number": company.pan_number,
        "description": company.description,
        "logo": company.logo,
        "verification_status": company.verification_status.value if company.verification_status else "pending",
        "is_active": company.is_active,
        "created_at": str(company.created_at) if company.created_at else None,
    }


def _job_summary(job: Job) -> dict:
    return {
        "id": job.id,
        "title": job.title,
        "category": job.category,
        "location": job.location,
        "status": job.status.value if job.status else None,
        "applications_count": len(job.applications),
        "posted_at": str(job.posted_at) if job.posted_at else None,
    }
