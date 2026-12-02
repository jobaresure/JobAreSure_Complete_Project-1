import os
import shutil
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..database.database import get_db
from ..database.models import Resume, User
from ..auth.authentication import get_current_user, get_current_user_optional
from ..config import settings
from .schemas import (
    ResumeDataSchema, CreateResumeRequest, PolishRequest, ATSAuditRequest,
    TailorRequest, GenerateResumeRequest
)
from .generator import (
    generate_profile_summary, score_resume, polish_resume_content, tailor_resume_for_job
)
from .pdf_generator import generate_pdf_resume
from .extractor import extract_text_from_file, parse_resume_text
from .transcription_service import transcribe_audio_file

router = APIRouter(prefix="/api/resume", tags=["Resume AI"])


def serialize_resume(resume: Resume) -> dict:
    return {
        "id": resume.id,
        "title": resume.title or "My Resume",
        "template": resume.template or "modern_ats",
        "resume_data": resume.resume_data or {},
        "resume_file": resume.resume_file,
        "score": resume.score or 0.0,
        "suggestions": resume.suggestions or [],
        "generated_at": str(resume.generated_at) if resume.generated_at else None,
        "updated_at": str(resume.updated_at) if resume.updated_at else None,
    }


# ── 1. Create Resume ─────────────────────────────────────────────────────────
@router.post("", status_code=status.HTTP_201_CREATED)
def create_resume(
    req: CreateResumeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    r_data = req.resume_data.dict() if req.resume_data else {}
    
    # Pre-fill name and email if empty
    if not r_data.get("personal_details", {}).get("name"):
        r_data.setdefault("personal_details", {})["name"] = current_user.name
    if not r_data.get("personal_details", {}).get("email"):
        r_data.setdefault("personal_details", {})["email"] = current_user.email
    if not r_data.get("personal_details", {}).get("phone") and current_user.phone:
        r_data.setdefault("personal_details", {})["phone"] = current_user.phone
    if not r_data.get("personal_details", {}).get("location") and current_user.location:
        r_data.setdefault("personal_details", {})["location"] = current_user.location

    score_result = score_resume(r_data, current_user.preferred_sector)

    resume = Resume(
        user_id=current_user.id,
        title=req.title or "My Resume",
        template=req.template or "modern_ats",
        resume_data=r_data,
        score=score_result["score"],
        suggestions=score_result["suggestions"],
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return serialize_resume(resume)


# ── 2. List Resumes for Current User ─────────────────────────────────────────
@router.get("")
def get_user_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.id.desc()).all()
    return [serialize_resume(r) for r in resumes]


# ── 3. Backward Compatibility Get Mine ────────────────────────────────────────
@router.get("/mine")
def get_my_latest_resume(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.id.desc()).first()
    if not resume:
        return {"resume": None, "score": 0, "suggestions": []}
    return serialize_resume(resume)


# ── 4. Get Resume by ID ──────────────────────────────────────────────────────
@router.get("/{resume_id}")
def get_resume_by_id(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return serialize_resume(resume)


# ── 5. Update Resume by ID ───────────────────────────────────────────────────
@router.put("/{resume_id}")
def update_resume(
    resume_id: int,
    req: CreateResumeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    r_data = req.resume_data.dict() if req.resume_data else resume.resume_data
    score_result = score_resume(r_data, current_user.preferred_sector)

    if req.title:
        resume.title = req.title
    if req.template:
        resume.template = req.template

    resume.resume_data = r_data
    resume.score = score_result["score"]
    resume.suggestions = score_result["suggestions"]

    db.commit()
    db.refresh(resume)

    return serialize_resume(resume)


# ── 6. Delete Resume by ID ───────────────────────────────────────────────────
@router.delete("/{resume_id}")
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted successfully", "id": resume_id}


# ── 7. Duplicate Resume by ID ────────────────────────────────────────────────
@router.post("/{resume_id}/duplicate")
def duplicate_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    new_resume = Resume(
        user_id=current_user.id,
        title=f"{resume.title} (Copy)",
        template=resume.template,
        resume_data=resume.resume_data,
        score=resume.score,
        suggestions=resume.suggestions,
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)

    return serialize_resume(new_resume)


# ── 8. AI Generate Content / Enhance Resume ──────────────────────────────────
@router.post("/generate")
def generate_resume_content(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    # Case A: Enhance complete ResumeData structure (called by ResumeBuddy Studio)
    if "resumeData" in payload:
        raw_resume = payload.get("resumeData") or {}
        target_role = payload.get("targetRole") or raw_resume.get("personal_details", {}).get("job_title", "")
        template = payload.get("template") or raw_resume.get("template", "modern_ats")

        pd = raw_resume.setdefault("personal_details", {})
        if target_role and not pd.get("job_title"):
            pd["job_title"] = target_role
        if current_user:
            if not pd.get("name") and current_user.name:
                pd["name"] = current_user.name
            if not pd.get("email") and current_user.email:
                pd["email"] = current_user.email

        raw_resume["template"] = template

        # Generate summary if not present or sparse
        skills = raw_resume.get("skills", [])
        if not raw_resume.get("summary"):
            raw_resume["summary"] = generate_profile_summary(
                name=pd.get("name", ""),
                education=raw_resume.get("education", [{}])[0].get("degree", "") if raw_resume.get("education") else "",
                experience_years=len(raw_resume.get("experience", [])),
                skills=skills,
                preferred_sector="",
                target_job_title=target_role
            )

        return {
            "success": True,
            "resumeData": raw_resume,
            "data": {"resumeData": raw_resume}
        }

    # Case B: Standard summary generation request
    target_job_title = payload.get("target_job_title") or payload.get("targetRole") or ""
    skills = payload.get("skills") or []
    education = payload.get("education") or ""
    experience_years = payload.get("experience_years") or 0
    name = current_user.name if current_user else ""

    summary = generate_profile_summary(
        name=name,
        education=education,
        experience_years=experience_years,
        skills=skills,
        preferred_sector="",
        target_job_title=target_job_title
    )

    return {
        "success": True,
        "summary": summary,
        "target_job_title": target_job_title,
        "data": {
            "summary": summary,
            "target_job_title": target_job_title
        }
    }


# ── Speech Transcribe ────────────────────────────────────────────────────────
@router.post("/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No audio file was uploaded."
        )

    try:
        file_bytes = await file.read()
        if not file_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded audio file is empty (0 bytes)."
            )

        result = transcribe_audio_file(file_bytes, file.filename)
        return {
            "success": True,
            "transcript": result["english_transcript"],
            "original_transcript": result["original_transcript"],
            "english_transcript": result["english_transcript"],
            "detected_language": result["detected_language"],
            "language_name": result["language_name"],
            "language_probability": result["language_probability"],
            "is_translated": result["is_translated"],
            "duration": result["duration"],
            "filename": file.filename
        }
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Speech transcription failed: {str(e)}"
        )


# ── Extract Text ─────────────────────────────────────────────────────────────
@router.post("/extract")
def extract_resume_from_text(
    payload: dict,
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    text = payload.get("text", "")
    target_role = payload.get("targetRole", "")
    if not text or not text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Input text cannot be empty. Please provide information about yourself."
        )

    resume_data = parse_resume_text(text, target_role=target_role)
    if current_user:
        if not resume_data["personal_details"]["name"] and current_user.name:
            resume_data["personal_details"]["name"] = current_user.name
        if not resume_data["personal_details"]["email"] and current_user.email:
            resume_data["personal_details"]["email"] = current_user.email

    return {
        "success": True,
        "resumeData": resume_data,
        "data": {"resumeData": resume_data}
    }



# ── 9. AI Polish Section ─────────────────────────────────────────────────────
@router.post("/polish")
def polish_section(
    req: PolishRequest,
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    result = polish_resume_content(
        section=req.section,
        content=req.content,
        target_job_title=req.target_job_title,
        context=req.context
    )
    return result


# ── 10. ATS Audit Analysis ───────────────────────────────────────────────────
@router.post("/ats")
def audit_ats(
    req: ATSAuditRequest,
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    r_data = req.resume_data.dict() if req.resume_data else {}
    preferred_sector = current_user.preferred_sector if current_user else None
    score_result = score_resume(r_data, preferred_sector)
    return score_result


# ── 11. Tailor Resume for Job Description ────────────────────────────────────
@router.post("/tailor")
def tailor_resume(
    req: TailorRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    r_data = {}
    if req.resume_id:
        resume = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
        if resume:
            r_data = resume.resume_data
    if not r_data and req.resume_data:
        r_data = req.resume_data.dict()

    tailored = tailor_resume_for_job(
        resume_data=r_data,
        job_title=req.job_title,
        job_description=req.job_description
    )
    return tailored


# ── 12. Upload & Extract Resume File ─────────────────────────────────────────
@router.post("/upload")
async def upload_and_extract_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    allowed_exts = [".pdf", ".docx", ".doc"]
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Invalid file format. Upload PDF or DOCX file.")

    temp_dir = f"{settings.UPLOAD_DIR}/temp_uploads"
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, f"upload_{current_user.id}_{file.filename}")

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        raw_text = extract_text_from_file(temp_path, file.filename)
        parsed_data = parse_resume_text(raw_text)
        return {
            "filename": file.filename,
            "extracted_data": parsed_data
        }
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# ── 13. Download PDF ─────────────────────────────────────────────────────────
@router.post("/{resume_id}/pdf")
def download_resume_pdf_by_id(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume or not resume.resume_data:
        raise HTTPException(status_code=404, detail="Resume not found or has no data.")

    out_dir = f"{settings.UPLOAD_DIR}/resumes"
    os.makedirs(out_dir, exist_ok=True)
    output_path = f"{out_dir}/resume_{current_user.id}_{resume.id}.pdf"

    template_name = resume.template or "modern_ats"
    generate_pdf_resume(resume.resume_data, output_path, template_name=template_name)

    resume.resume_file = output_path
    db.commit()

    safe_title = (resume.title or "Resume").replace(" ", "_")
    safe_name = (current_user.name or "User").replace(" ", "_")

    return FileResponse(
        path=output_path,
        media_type="application/pdf",
        filename=f"{safe_name}_{safe_title}.pdf"
    )
