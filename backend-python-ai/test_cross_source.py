from app.database.database import SessionLocal, engine, Base
from app.database.models import Job, Company, JobStatus
from app.jobs.job_discovery_agent import generate_canonical_content_fingerprint

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# 1. Create company
comp = db.query(Company).filter(Company.company_name == "Example Technologies").first()
if not comp:
    comp = Company(company_name="Example Technologies", email="careers@example.com", password_hash="hash")
    db.add(comp)
    db.commit()
    db.refresh(comp)

# 2. Source A post
fp1 = generate_canonical_content_fingerprint("Example Technologies", "Python Developer", "Chennai", "full_time")
job1 = db.query(Job).filter(Job.fingerprint == fp1).first()
if not job1:
    job1 = Job(
        company_id=comp.id,
        title="Python Developer",
        category="Technology",
        description="Develop Python backends.",
        location="Chennai",
        employment_type="full_time",
        status=JobStatus.active,
        source_type="EXTERNAL",
        source_name="Source A",
        source_url="https://sourceA.com/job/123",
        external_job_id="SRC-A-123",
        fingerprint=fp1,
        source_references=[{"source_name": "Source A", "source_url": "https://sourceA.com/job/123"}]
    )
    db.add(job1)
    db.commit()
    print("Job 1 created from Source A with ID:", job1.id)

# 3. Source B post with slightly different company name format & different URL
fp2 = generate_canonical_content_fingerprint("Example Technologies Pvt Ltd", "Python Developer", "Chennai", "full_time")
existing = db.query(Job).filter(Job.fingerprint == fp2).first()
print("Existing Job Matched for Source B?", existing is not None)

if existing:
    refs = list(existing.source_references or [])
    new_ref = {"source_name": "Source B", "source_url": "https://sourceB.com/jobs/python-developer"}
    if not any(r.get("source_url") == new_ref["source_url"] for r in refs):
        refs.append(new_ref)
        existing.source_references = refs
        db.commit()
    print("Updated Source References on Canonical Job:", existing.source_references)

canonical_count = db.query(Job).filter(Job.fingerprint == fp1).count()
print("Canonical Jobs Count in Database:", canonical_count)

db.close()
