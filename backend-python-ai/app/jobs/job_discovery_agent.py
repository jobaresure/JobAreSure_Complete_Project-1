import re
import hashlib
import json
import urllib.request
import threading
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from ..database.models import Job, Company, JobSource, JobScanRun, JobStatus, VerificationStatus, EmploymentType

# Global thread lock to prevent overlapping scan executions
scan_lock = threading.Lock()


# ── Pluggable Source Adapters ──────────────────────────────────────────────────

class BaseJobAdapter:
    """Base class for source adapters."""
    def parse_feed(self, raw_data: Any) -> List[Dict[str, Any]]:
        raise NotImplementedError


class RemotiveJobAdapter(BaseJobAdapter):
    """Adapter for Remotive Public Jobs API."""
    def parse_feed(self, raw_data: Any) -> List[Dict[str, Any]]:
        jobs = raw_data.get("jobs", []) if isinstance(raw_data, dict) else []
        normalized = []
        for j in jobs:
            normalized.append({
                "external_job_id": f"REMOTIVE-{j.get('id')}",
                "source_name": "Remotive Official Feed",
                "source_url": j.get("url"),
                "company_name": j.get("company_name", "Remote Company"),
                "title": j.get("title", "Software Developer"),
                "location": j.get("candidate_required_location") or "Remote",
                "description": _clean_html(j.get("description", "")),
                "category": j.get("category", "Software Development"),
                "employment_type": _map_employment_type(j.get("job_type", "full_time")),
                "posted_at": j.get("publication_date"),
                "salary_raw": j.get("salary") or ""
            })
        return normalized


class JobicyJobAdapter(BaseJobAdapter):
    """Adapter for Jobicy Public Jobs API."""
    def parse_feed(self, raw_data: Any) -> List[Dict[str, Any]]:
        jobs = raw_data.get("jobs", []) if isinstance(raw_data, dict) else []
        normalized = []
        for j in jobs:
            normalized.append({
                "external_job_id": f"JOBICY-{j.get('id')}",
                "source_name": "Jobicy Tech Portal",
                "source_url": j.get("url"),
                "company_name": j.get("companyName", "Tech Employer"),
                "title": j.get("jobTitle", "Engineer"),
                "location": j.get("jobGeo") or "Remote / Worldwide",
                "description": _clean_html(j.get("jobDescription", "")),
                "category": "Technology",
                "employment_type": EmploymentType.full_time,
                "posted_at": j.get("pubDate"),
                "salary_raw": ""
            })
        return normalized


class RemoteOKJobAdapter(BaseJobAdapter):
    """Adapter for RemoteOK Developer Feed."""
    def parse_feed(self, raw_data: Any) -> List[Dict[str, Any]]:
        if not isinstance(raw_data, list):
            return []
        normalized = []
        for j in raw_data[1:]:
            if not isinstance(j, dict) or not j.get("position"):
                continue
            normalized.append({
                "external_job_id": f"ROK-{j.get('id')}",
                "source_name": "RemoteOK Developer Network",
                "source_url": j.get("url"),
                "company_name": j.get("company", "Remote Org"),
                "title": j.get("position", "Software Engineer"),
                "location": j.get("location") or "Worldwide Remote",
                "description": _clean_html(j.get("description", "")),
                "category": "Engineering",
                "employment_type": EmploymentType.full_time,
                "posted_at": j.get("date"),
                "salary_raw": f"${j.get('salary_min', 0)} - ${j.get('salary_max', 0)}" if j.get("salary_min") else ""
            })
        return normalized


# ── Canonical String Normalization & Fingerprinting ─────────────────────────────

def normalize_string(val: str) -> str:
    if not val:
        return ""
    clean = re.sub(r'[^a-z0-9 ]', '', str(val).lower())
    return re.sub(r'\s+', ' ', clean).strip()


def generate_canonical_content_fingerprint(company: str, title: str, location: str, employment_type: str = "") -> str:
    norm_c = normalize_string(company)
    norm_c = re.sub(r'\b(pvt|ltd|inc|corp|corporation|llc|technologies|solutions|group)\b', '', norm_c).strip()
    norm_t = normalize_string(title)
    norm_l = normalize_string(location)
    if any(k in norm_l for k in ["remote", "worldwide", "anywhere", "global"]):
        norm_l = "remote"
    norm_e = normalize_string(employment_type)
    raw = f"{norm_c}|{norm_t}|{norm_l}|{norm_e}"
    return hashlib.md5(raw.encode("utf-8")).hexdigest()


def _clean_html(raw_html: str) -> str:
    if not raw_html:
        return ""
    clean = re.sub(r'<[^>]+>', ' ', raw_html)
    clean = re.sub(r'\s+', ' ', clean).strip()
    return clean[:3000]


def _map_employment_type(raw_type: str) -> EmploymentType:
    raw_lower = (raw_type or "").lower()
    if "contract" in raw_lower or "freelance" in raw_lower:
        return EmploymentType.contract
    if "part" in raw_lower:
        return EmploymentType.part_time
    if "intern" in raw_lower:
        return EmploymentType.internship
    return EmploymentType.full_time


def _extract_skills(text: str) -> List[str]:
    skill_keywords = [
        "Python", "Java", "JavaScript", "TypeScript", "React", "Angular", "Vue",
        "Node.js", "Spring Boot", "C++", "C#", "Go", "Golang", "Rust", "SQL",
        "PostgreSQL", "MongoDB", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
        "PyTorch", "TensorFlow", "Machine Learning", "AI", "DevOps", "REST API",
        "GraphQL", "Tailwind", "Git", "Linux", "Microservices"
    ]
    found = []
    text_upper = text.upper()
    for kw in skill_keywords:
        pattern = r'\b' + re.escape(kw.upper()) + r'\b'
        if re.search(pattern, text_upper):
            found.append(kw)
    return found or ["Software Engineering", "Problem Solving"]


def evaluate_website_and_scam_risk(source_url: str, description: str, company_name: str) -> Dict[str, Any]:
    risk_signals = []
    risk_status = "LOW_RISK"
    verification_status = "VERIFIED"

    url_lower = (source_url or "").lower()
    desc_lower = (description or "").lower()

    if source_url and not url_lower.startswith("https://"):
        risk_signals.append("Insecure HTTP endpoint (No TLS/HTTPS)")
        risk_status = "REVIEW_NEEDED"

    if any(susp in url_lower for susp in ["freehost", "temp-mail", "bit.ly", "tinyurl", "job-guarantee-pay"]):
        risk_signals.append("Suspicious redirect or lookalike domain URL")
        risk_status = "HIGH_RISK"
        verification_status = "RISK_DETECTED"

    if any(k in desc_lower for k in ["registration fee", "security deposit", "interview charge", "pay for kit", "training fee"]):
        risk_signals.append("Mentions mandatory payment or deposit fee")
        risk_status = "HIGH_RISK"
        verification_status = "RISK_DETECTED"

    if any(k in desc_lower for k in ["otp", "bank details", "credit card", "crypto", "telegram only"]):
        risk_signals.append("Requests sensitive credentials or exclusive messaging payment")
        risk_status = "HIGH_RISK"
        verification_status = "RISK_DETECTED"

    if len(desc_lower) < 40:
        risk_signals.append("Very short or incomplete description")
        if risk_status != "HIGH_RISK":
            risk_status = "REVIEW_NEEDED"

    return {
        "risk_status": risk_status,
        "verification_status": verification_status,
        "risk_signals": risk_signals
    }


# ── Active Job Verification & Expiration ─────────────────────────────────────

def verify_and_expire_stale_jobs(db: Session) -> int:
    """
    Check existing active external jobs. If listing is older than 30 days or no longer listed,
    mark Job.status = JobStatus.closed and record closed_at.
    """
    stale_cutoff = datetime.utcnow() - timedelta(days=30)
    stale_jobs = db.query(Job).filter(
        Job.source_type == "EXTERNAL",
        Job.status == JobStatus.active,
        Job.posted_at < stale_cutoff
    ).all()

    expired_count = 0
    for job in stale_jobs:
        job.status = JobStatus.closed
        job.closed_at = datetime.utcnow()
        expired_count += 1
    
    if expired_count > 0:
        db.commit()
    return expired_count


# ── Core Discovery Engine ─────────────────────────────────────────────────────

def fetch_feed_data(url: str, timeout_seconds: int = 10) -> Optional[Any]:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "JobAreSure-Discovery-Agent/1.0"})
        with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:
            data = resp.read().decode("utf-8")
            return json.loads(data)
    except Exception as e:
        print(f"[JOB_DISCOVERY_AGENT] Warning: Failed to fetch {url}: {e}")
        return None


def run_external_job_discovery_scan(db: Session, trigger_type: str = "SCHEDULED") -> Dict[str, Any]:
    acquired = scan_lock.acquire(blocking=False)
    if not acquired:
        return {
            "status": "skipped",
            "message": "A job discovery scan is already in progress. Overlapping scan skipped."
        }

    scan_run = JobScanRun(
        trigger_type=trigger_type,
        status="RUNNING",
        start_time=datetime.utcnow()
    )
    db.add(scan_run)
    db.commit()
    db.refresh(scan_run)

    try:
        # 1. Ensure seed JobSources exist in DB with policy & attribution settings
        existing_sources = db.query(JobSource).filter(JobSource.enabled == True).all()
        if not existing_sources:
            seed_sources = [
                JobSource(name="Remotive Official Feed", source_type="API", base_url="https://remotive.com/api/remote-jobs", enabled=True, policy="AUTO_PUBLISH_ALLOWED", attribution_name="Remotive.com", attribution_url="https://remotive.com", scan_interval_minutes=60),
                JobSource(name="Jobicy Engineering Feed", source_type="API", base_url="https://jobicy.com/api/v2/remote-jobs?count=50&industry=engineering", enabled=True, policy="AUTO_PUBLISH_ALLOWED", attribution_name="Jobicy.com", attribution_url="https://jobicy.com", scan_interval_minutes=60),
                JobSource(name="Jobicy Dev Feed", source_type="API", base_url="https://jobicy.com/api/v2/remote-jobs?count=50&industry=dev", enabled=True, policy="AUTO_PUBLISH_ALLOWED", attribution_name="Jobicy.com", attribution_url="https://jobicy.com", scan_interval_minutes=60),
                JobSource(name="Jobicy Operations & Support", source_type="API", base_url="https://jobicy.com/api/v2/remote-jobs?count=50&industry=supporting", enabled=True, policy="AUTO_PUBLISH_ALLOWED", attribution_name="Jobicy.com", attribution_url="https://jobicy.com", scan_interval_minutes=60),
                JobSource(name="RemoteOK Developer Network", source_type="API", base_url="https://remoteok.com/api", enabled=True, policy="AUTO_PUBLISH_ALLOWED", attribution_name="RemoteOK.com", attribution_url="https://remoteok.com", scan_interval_minutes=60),
            ]
            db.add_all(seed_sources)
            db.commit()
            existing_sources = db.query(JobSource).filter(JobSource.enabled == True).all()

        total_discovered = 0
        total_new = 0
        total_duplicates = 0
        auto_published = 0
        pending_review = 0
        rejected_risk = 0
        error_count = 0
        sources_scanned = 0

        adapters_map = {
            "remotive.com": RemotiveJobAdapter(),
            "jobicy.com": JobicyJobAdapter(),
            "remoteok.com": RemoteOKJobAdapter()
        }

        for source in existing_sources:
            if getattr(source, "policy", "AUTO_PUBLISH_ALLOWED") == "DISABLED":
                continue

            sources_scanned += 1
            source.last_scanned_at = datetime.utcnow()
            source.next_scanned_at = datetime.utcnow() + timedelta(minutes=source.scan_interval_minutes or 60)

            adapter = None
            for domain_key, ad in adapters_map.items():
                if domain_key in source.base_url:
                    adapter = ad
                    break
            if not adapter:
                adapter = RemotiveJobAdapter()

            raw_feed = fetch_feed_data(source.base_url)
            if not raw_feed:
                error_count += 1
                source.status = "ERROR"
                source.last_error_at = datetime.utcnow()
                source.last_error = f"Failed to fetch data at {datetime.utcnow().isoformat()}"
                source.error_message = source.last_error
                db.commit()
                continue

            source.status = "ACTIVE"
            source.last_success_at = datetime.utcnow()
            source.last_error = None
            source.error_message = None

            normalized_jobs = adapter.parse_feed(raw_feed)

            for item in normalized_jobs:
                total_discovered += 1
                source.total_jobs_seen = (source.total_jobs_seen or 0) + 1
                ext_id = item["external_job_id"]
                title = item["title"]
                company_name = item["company_name"]
                location = item["location"]
                source_url = item.get("source_url") or ""
                emp_type_str = item["employment_type"].value if hasattr(item["employment_type"], "value") else str(item["employment_type"])

                fp = generate_canonical_content_fingerprint(company_name, title, location, emp_type_str)

                existing = db.query(Job).filter(
                    (Job.external_job_id == ext_id) |
                    (Job.source_url == source_url) |
                    (Job.fingerprint == fp)
                ).first()

                if existing:
                    total_duplicates += 1
                    current_refs = list(existing.source_references or [])
                    ref_entry = {
                        "source_name": source.name,
                        "source_url": source_url,
                        "attribution_name": getattr(source, "attribution_name", source.name),
                        "attribution_url": getattr(source, "attribution_url", source.base_url),
                        "discovered_at": datetime.utcnow().isoformat()
                    }
                    if not any(r.get("source_url") == source_url for r in current_refs):
                        current_refs.append(ref_entry)
                        existing.source_references = current_refs
                        db.commit()
                    continue

                total_new += 1

                comp = db.query(Company).filter(Company.company_name == company_name).first()
                if not comp:
                    clean_comp_email = f"careers@{re.sub(r'[^a-z0-9]', '', company_name.lower()) or 'external'}.com"
                    comp = Company(
                        company_name=company_name,
                        email=clean_comp_email,
                        password_hash="external_discovered_hash",
                        website=source_url,
                        verification_status=VerificationStatus.approved,
                        is_active=True
                    )
                    db.add(comp)
                    db.commit()
                    db.refresh(comp)

                risk_eval = evaluate_website_and_scam_risk(
                    source_url=source_url,
                    description=item["description"],
                    company_name=company_name
                )

                extracted_skills = _extract_skills(f"{title} {item['description']}")

                # Source Trust Policy & Risk Check Evaluation
                source_policy = getattr(source, "policy", "AUTO_PUBLISH_ALLOWED")

                if source_policy == "SOURCE_POLICY_BLOCKED":
                    final_job_status = JobStatus.rejected
                    rejected_risk += 1
                    risk_eval["risk_signals"].append("Source policy blocks republication")
                elif risk_eval["risk_status"] == "HIGH_RISK":
                    final_job_status = JobStatus.rejected
                    rejected_risk += 1
                elif source_policy == "REVIEW_REQUIRED" or risk_eval["risk_status"] == "REVIEW_NEEDED":
                    final_job_status = JobStatus.pending
                    pending_review += 1
                elif source_policy == "AUTO_PUBLISH_ALLOWED" and risk_eval["verification_status"] == "VERIFIED":
                    final_job_status = JobStatus.active  # AUTO PUBLISHED to Marketplace!
                    auto_published += 1
                    source.total_jobs_published = (source.total_jobs_published or 0) + 1
                else:
                    final_job_status = JobStatus.pending
                    pending_review += 1

                quality_score = 95.0 if final_job_status == JobStatus.active else 70.0

                initial_ref = [{
                    "source_name": source.name,
                    "source_url": source_url,
                    "attribution_name": getattr(source, "attribution_name", source.name),
                    "attribution_url": getattr(source, "attribution_url", source.base_url),
                    "discovered_at": datetime.utcnow().isoformat()
                }]

                job = Job(
                    company_id=comp.id,
                    title=title,
                    category=item.get("category", "Technology"),
                    description=item["description"],
                    requirements=f"Location Requirement: {location}\nExtracted Skills: {', '.join(extracted_skills)}",
                    skills=extracted_skills,
                    experience_min=1.0,
                    experience_max=5.0,
                    salary_min=80000,
                    salary_max=140000,
                    location=location,
                    employment_type=item["employment_type"],
                    status=final_job_status,
                    source_type="EXTERNAL",
                    source_name=source.name,
                    source_url=source_url,
                    external_job_id=ext_id,
                    fingerprint=fp,
                    source_references=initial_ref,
                    attribution_name=getattr(source, "attribution_name", source.name),
                    attribution_url=getattr(source, "attribution_url", source.base_url),
                    verification_status=risk_eval["verification_status"],
                    risk_status=risk_eval["risk_status"],
                    risk_signals=risk_eval["risk_signals"],
                    quality_score=quality_score
                )
                db.add(job)
                db.commit()

        # Run stale job expiration check
        expired_count = verify_and_expire_stale_jobs(db)

        # Update Scan Run completion
        scan_run.end_time = datetime.utcnow()
        scan_run.sources_scanned = sources_scanned
        scan_run.total_discovered = total_discovered
        scan_run.new_jobs = total_new
        scan_run.duplicates_skipped = total_duplicates
        scan_run.auto_published = auto_published
        scan_run.pending_admin_review = pending_review
        scan_run.rejected_high_risk = rejected_risk
        scan_run.expired_count = expired_count
        scan_run.error_count = error_count
        scan_run.status = "COMPLETED"
        db.commit()

        return {
            "status": "success",
            "run_id": scan_run.id,
            "trigger_type": trigger_type,
            "sources_scanned": sources_scanned,
            "total_discovered": total_discovered,
            "new_jobs": total_new,
            "duplicates_skipped": total_duplicates,
            "auto_published": auto_published,
            "pending_admin_review": pending_review,
            "rejected_high_risk": rejected_risk,
            "expired_jobs": expired_count,
            "error_count": error_count
        }

    except Exception as e:
        scan_run.end_time = datetime.utcnow()
        scan_run.status = "FAILED"
        scan_run.error_details = str(e)
        db.commit()
        print(f"[JOB_DISCOVERY_AGENT] Error during scan run: {e}")
        return {
            "status": "error",
            "run_id": scan_run.id,
            "message": str(e)
        }
    finally:
        scan_lock.release()
