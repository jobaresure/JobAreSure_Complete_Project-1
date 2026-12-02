from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, Float,
    ForeignKey, JSON, Enum as SAEnum, BigInteger
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from .database import Base


class UserRole(str, enum.Enum):
    seeker = "seeker"
    company = "company"
    admin = "admin"


class VerificationStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class JobStatus(str, enum.Enum):
    pending = "pending"
    active = "active"
    closed = "closed"
    rejected = "rejected"


class ApplicationStatus(str, enum.Enum):
    applied = "applied"
    shortlisted = "shortlisted"
    rejected = "rejected"
    hired = "hired"


class EmploymentType(str, enum.Enum):
    full_time = "full_time"
    part_time = "part_time"
    contract = "contract"
    internship = "internship"
    freelance = "freelance"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    password_hash = Column(String(500), nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.seeker)
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    location = Column(String(200), nullable=True)
    education = Column(String(200), nullable=True)
    skills = Column(JSON, default=list)
    experience_years = Column(Float, default=0)
    preferred_sector = Column(String(200), nullable=True)
    expected_salary = Column(Integer, nullable=True)
    profile_pic = Column(String(500), nullable=True)
    resume_path = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    is_blocked = Column(Boolean, default=False)
    profile_complete = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    applications = relationship("Application", back_populates="user", cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="user", cascade="all, delete-orphan")
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(300), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    password_hash = Column(String(500), nullable=False)
    address = Column(Text, nullable=True)
    industry = Column(String(200), nullable=True)
    website = Column(String(500), nullable=True)
    gst_number = Column(String(50), nullable=True)
    cin_number = Column(String(50), nullable=True)
    pan_number = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    logo = Column(String(500), nullable=True)
    verification_status = Column(SAEnum(VerificationStatus), default=VerificationStatus.pending)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    is_blocked = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    jobs = relationship("Job", back_populates="company", cascade="all, delete-orphan")
    documents = relationship("CompanyDocument", back_populates="company", cascade="all, delete-orphan")


class CompanyDocument(Base):
    __tablename__ = "company_documents"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    doc_type = Column(String(100), nullable=False)  # registration, gst, identity
    file_path = Column(String(500), nullable=False)
    original_name = Column(String(300), nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    company = relationship("Company", back_populates="documents")


class JobCategory(Base):
    __tablename__ = "job_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), unique=True, nullable=False)
    sub_categories = Column(JSON, default=list)
    description = Column(Text, nullable=True)
    icon = Column(String(100), nullable=True)

    jobs = relationship("Job", back_populates="category_rel")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("job_categories.id"), nullable=True)
    title = Column(String(300), nullable=False)
    category = Column(String(200), nullable=True)
    sub_category = Column(String(200), nullable=True)
    description = Column(Text, nullable=False)
    requirements = Column(Text, nullable=True)
    skills = Column(JSON, default=list)
    experience_min = Column(Float, default=0)
    experience_max = Column(Float, default=0)
    salary_min = Column(Integer, default=0)
    salary_max = Column(Integer, default=0)
    location = Column(String(200), nullable=True)
    employment_type = Column(SAEnum(EmploymentType), default=EmploymentType.full_time)
    status = Column(SAEnum(JobStatus), default=JobStatus.pending)
    rejection_reason = Column(Text, nullable=True)
    views = Column(Integer, default=0)

    # Extended Trust & Discovery metadata
    source_type = Column(String(50), default="RECRUITER") # RECRUITER, EXTERNAL
    source_name = Column(String(200), default="Recruiter")
    source_url = Column(String(500), nullable=True)
    external_job_id = Column(String(200), nullable=True)
    fingerprint = Column(String(64), index=True, nullable=True)
    source_references = Column(JSON, default=list) # List of source provenance [{source_name, url, fetched_at}]
    attribution_name = Column(String(200), nullable=True)
    attribution_url = Column(String(500), nullable=True)
    verification_status = Column(String(100), default="VERIFIED") # VERIFIED, OFFICIAL_SOURCE, PENDING_VERIFICATION, REVIEW_NEEDED, RISK_DETECTED
    risk_status = Column(String(50), default="LOW_RISK") # LOW_RISK, REVIEW_NEEDED, HIGH_RISK
    risk_signals = Column(JSON, default=list)
    quality_score = Column(Float, default=85.0)

    posted_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    company = relationship("Company", back_populates="jobs")
    category_rel = relationship("JobCategory", back_populates="jobs")
    applications = relationship("Application", back_populates="job", cascade="all, delete-orphan")
    saved_by = relationship("SavedJob", back_populates="job", cascade="all, delete-orphan")


class JobSource(Base):
    __tablename__ = "job_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    source_type = Column(String(50), default="API")  # API, RSS, HTML
    base_url = Column(String(500), nullable=False)
    enabled = Column(Boolean, default=True)
    policy = Column(String(50), default="AUTO_PUBLISH_ALLOWED")  # AUTO_PUBLISH_ALLOWED, REVIEW_REQUIRED, DISABLED, SOURCE_POLICY_BLOCKED
    attribution_name = Column(String(200), nullable=True)
    attribution_url = Column(String(500), nullable=True)
    last_scanned_at = Column(DateTime(timezone=True), nullable=True)
    last_success_at = Column(DateTime(timezone=True), nullable=True)
    last_error_at = Column(DateTime(timezone=True), nullable=True)
    next_scanned_at = Column(DateTime(timezone=True), nullable=True)
    scan_interval_minutes = Column(Integer, default=60)
    status = Column(String(50), default="ACTIVE")  # ACTIVE, ERROR
    last_error = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    total_jobs_seen = Column(Integer, default=0)
    total_jobs_published = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class JobScanRun(Base):
    __tablename__ = "job_scan_runs"

    id = Column(Integer, primary_key=True, index=True)
    start_time = Column(DateTime(timezone=True), server_default=func.now())
    end_time = Column(DateTime(timezone=True), nullable=True)
    trigger_type = Column(String(50), default="SCHEDULED")  # MANUAL, SCHEDULED
    sources_scanned = Column(Integer, default=0)
    total_discovered = Column(Integer, default=0)
    new_jobs = Column(Integer, default=0)
    duplicates_skipped = Column(Integer, default=0)
    auto_published = Column(Integer, default=0)
    pending_admin_review = Column(Integer, default=0)
    rejected_high_risk = Column(Integer, default=0)
    expired_count = Column(Integer, default=0)
    error_count = Column(Integer, default=0)
    status = Column(String(50), default="RUNNING")  # RUNNING, COMPLETED, FAILED
    error_details = Column(Text, nullable=True)





class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    status = Column(SAEnum(ApplicationStatus), default=ApplicationStatus.applied)
    cover_letter = Column(Text, nullable=True)
    note = Column(Text, nullable=True)
    applied_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="applications")
    job = relationship("Job", back_populates="applications")


class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    saved_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="saved_jobs")
    job = relationship("Job", back_populates="saved_by")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), default="My Resume")
    template = Column(String(100), default="modern_ats")
    resume_data = Column(JSON, default=dict)
    resume_file = Column(String(500), nullable=True)
    score = Column(Float, default=0.0)
    suggestions = Column(JSON, default=list)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="resumes")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_email = Column(String(200), nullable=True)
    action = Column(String(200), nullable=False)
    resource = Column(String(200), nullable=True)
    details = Column(JSON, default=dict)
    ip_address = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


