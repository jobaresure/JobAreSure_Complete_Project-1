import os
import re
import shutil
import tempfile
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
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
    
    # Pre-fill from authenticated profile ONLY when explicitly requested
    if req.use_profile_defaults:
        pd = r_data.setdefault("personal_details", {})
        if not pd.get("name") and current_user.name:
            pd["name"] = current_user.name
        if not pd.get("email") and current_user.email:
            pd["email"] = current_user.email
        if not pd.get("phone") and current_user.phone:
            pd["phone"] = current_user.phone
        if not pd.get("location") and current_user.location:
            pd["location"] = current_user.location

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
        raw_resume = dict(payload.get("resumeData") or {})
        raw_pd = dict(raw_resume.get("personal_details") or {})
        target_role = (payload.get("targetRole") or raw_pd.get("job_title") or "").strip()
        template = (payload.get("template") or raw_resume.get("template") or "modern_ats").strip().lower()
        if template not in {"modern_ats", "classic", "developer", "fresher"}:
            template = "modern_ats"

        if target_role and not raw_pd.get("job_title"):
            raw_pd["job_title"] = target_role

        raw_resume["personal_details"] = raw_pd
        raw_resume["template"] = template

        # Only generate summary if not already provided by candidate
        skills = raw_resume.get("skills", []) or []
        if not (raw_resume.get("summary") or "").strip():
            education_list = raw_resume.get("education") or []
            edu_degree = education_list[0].get("degree", "") if education_list and isinstance(education_list[0], dict) else ""
            raw_resume["summary"] = generate_profile_summary(
                name=raw_pd.get("name", ""),
                education=edu_degree,
                experience_years=len(raw_resume.get("experience") or []),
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
    # Never silently inject logged-in user's name/email when extracting from text;
    # missing fields stay empty so candidates are strictly isolated.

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
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required to tailor a saved resume by ID.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        resume = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Resume not found")
        r_data = resume.resume_data or {}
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
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No file was uploaded.")

    allowed_exts = [".pdf", ".docx"]
    safe_filename = os.path.basename(file.filename)
    ext = os.path.splitext(safe_filename)[1].lower()
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Invalid file format. Upload a PDF or DOCX file.")

    temp_dir = f"{settings.UPLOAD_DIR}/temp_uploads"
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, f"upload_{current_user.id}_{safe_filename}")

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        if os.path.getsize(temp_path) == 0:
            raise HTTPException(status_code=400, detail="Uploaded resume file is empty (0 bytes).")
        raw_text = extract_text_from_file(temp_path, safe_filename)
        parsed_data = parse_resume_text(raw_text)
        return {
            "filename": safe_filename,
            "extracted_data": parsed_data
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


def _safe_filename_part(val: str, fallback: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", (val or "").strip()).strip("_")
    return cleaned or fallback


# ── 13. Stateless PDF Generation from Latest Resume Data ─────────────────────
@router.post("/pdf")
def generate_resume_pdf_from_data(
    payload: dict,
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    resume_data = payload.get("resumeData") or payload.get("resume_data") or payload
    if not isinstance(resume_data, dict):
        raise HTTPException(status_code=400, detail="Invalid resume data payload.")

    template_name = (
        payload.get("template")
        or resume_data.get("template")
        or "modern_ats"
    )
    temp_pdf = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    output_path = temp_pdf.name
    temp_pdf.close()

    generate_pdf_resume(resume_data, output_path, template_name=template_name)

    candidate_name = (resume_data.get("personal_details") or {}).get("name", "")
    safe_name = _safe_filename_part(candidate_name, "Resume")

    return FileResponse(
        path=output_path,
        media_type="application/pdf",
        filename=f"{safe_name}_Resume.pdf",
        background=BackgroundTask(lambda p: os.path.exists(p) and os.remove(p), output_path)
    )


# ── 14. Download PDF by Saved Resume ID ──────────────────────────────────────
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

    template_name = resume.template or resume.resume_data.get("template") or "modern_ats"
    generate_pdf_resume(resume.resume_data, output_path, template_name=template_name)

    resume.resume_file = output_path
    db.commit()

    candidate_name = (resume.resume_data.get("personal_details") or {}).get("name", "")
    safe_title = _safe_filename_part(resume.title, "Resume")
    safe_name = _safe_filename_part(candidate_name, "Candidate")

    return FileResponse(
        path=output_path,
        media_type="application/pdf",
        filename=f"{safe_name}_{safe_title}.pdf"
    )
