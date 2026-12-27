from pydantic import BaseModel, validator
from typing import Optional, List, Dict, Any


def ensure_str(v: Any) -> str:
    if v is None:
        return ""
    return str(v).strip()


class PersonalDetailsSchema(BaseModel):
    name: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    job_title: str = ""
    website: str = ""
    linkedin: str = ""
    github: str = ""

    @validator("name", "email", "phone", "location", "job_title", "website", "linkedin", "github", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class EducationSchema(BaseModel):
    degree: str = ""
    institution: str = ""
    year: str = ""
    grade: str = ""
    location: str = ""
    description: str = ""

    @validator("degree", "institution", "year", "grade", "location", "description", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class ExperienceSchema(BaseModel):
    role: str = ""
    company: str = ""
    duration: str = ""
    location: str = ""
    description: str = ""
    achievements: str = ""

    @validator("role", "company", "duration", "location", "description", "achievements", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class ProjectSchema(BaseModel):
    title: str = ""
    tech: str = ""
    description: str = ""
    link: str = ""

    @validator("title", "tech", "description", "link", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class CertificationSchema(BaseModel):
    name: str = ""
    issuer: str = ""
    year: str = ""

    @validator("name", "issuer", "year", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class AchievementSchema(BaseModel):
    title: str = ""
    description: str = ""
    year: str = ""

    @validator("title", "description", "year", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class LanguageSchema(BaseModel):
    language: str = ""
    proficiency: str = ""

    @validator("language", "proficiency", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


ALLOWED_TEMPLATES = {"modern_ats", "classic", "developer", "fresher"}


def normalize_template(v: Any) -> str:
    t = ensure_str(v).lower()
    return t if t in ALLOWED_TEMPLATES else "modern_ats"


class ResumeDataSchema(BaseModel):
    personal_details: PersonalDetailsSchema = PersonalDetailsSchema()
    summary: str = ""
    education: List[EducationSchema] = []
    experience: List[ExperienceSchema] = []
    projects: List[ProjectSchema] = []
    skills: List[str] = []
    certifications: List[CertificationSchema] = []
    achievements: List[AchievementSchema] = []
    languages: List[LanguageSchema] = []
    template: str = "modern_ats"

    @validator("summary", pre=True, always=True)
    def validate_str_fields(cls, v):
        return ensure_str(v)

    @validator("template", pre=True, always=True)
    def validate_template(cls, v):
        return normalize_template(v)

    @validator("skills", pre=True, always=True)
    def validate_skills(cls, v):
        if not v:
            return []
        if isinstance(v, list):
            return [ensure_str(item) for item in v if item is not None and str(item).strip()]
        return [ensure_str(v)]


class CreateResumeRequest(BaseModel):
    title: Optional[str] = "My Resume"
    template: Optional[str] = "modern_ats"
    resume_data: Optional[ResumeDataSchema] = ResumeDataSchema()
    use_profile_defaults: Optional[bool] = False

    @validator("template", pre=True, always=True)
    def validate_template(cls, v):
        return normalize_template(v)


class PolishRequest(BaseModel):
    section: str = "summary" # summary, experience, project, achievement
    content: str = ""
    target_job_title: Optional[str] = ""
    context: Optional[Dict[str, Any]] = {}

    @validator("section", "content", "target_job_title", pre=True, always=True)
    def validate_strings(cls, v):
        return ensure_str(v)


class ATSAuditRequest(BaseModel):
    resume_data: ResumeDataSchema
    target_job_title: Optional[str] = ""
    target_job_description: Optional[str] = ""


class TailorRequest(BaseModel):
    resume_id: Optional[int] = None
    resume_data: Optional[ResumeDataSchema] = None
    job_title: str = ""
    job_description: str = ""
    company_name: Optional[str] = ""


class GenerateResumeRequest(BaseModel):
    target_job_title: str = ""
    skills: List[str] = []
    career_objective: str = ""
    education: str = ""
    experience_years: float = 0.0
