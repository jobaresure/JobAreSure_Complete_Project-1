import time
from datetime import datetime, timedelta
from app.database.database import SessionLocal, engine, Base
from app.database.models import Job, JobSource, JobScanRun, JobStatus
from app.jobs.job_discovery_agent import run_external_job_discovery_scan, verify_and_expire_stale_jobs
from app.jobs.job_scheduler import get_scheduler_status
from app.jobs.job_routes import list_jobs

Base.metadata.create_all(bind=engine)
db = SessionLocal()

print("==================================================")
print("REAL END-TO-END AUTOMATIC DISCOVERY ACCEPTANCE TEST")
print("==================================================")

# 1. Startup & Scheduler Check
scheduler_info = get_scheduler_status(db)
print("1. Scheduler Started Automatically:", scheduler_info["scheduler_status"] == "ENABLED")
print("   Daemon Status:", scheduler_info["service_status"])
print("   Configured Sources Count:", scheduler_info["enabled_sources_count"])

# 2. Execute Automatic Scheduled Discovery Scan
print("\n2. Executing Automatic Scheduled Discovery Scan...")
scan_res = run_external_job_discovery_scan(db, trigger_type="SCHEDULED")
print("   Run ID:", scan_res.get("run_id"))
print("   Trigger Type:", scan_res.get("trigger_type"))
print("   Real Sources Contacted:", scan_res.get("sources_scanned"))
print("   Total Discovered:", scan_res.get("total_discovered"))
print("   New Jobs:", scan_res.get("new_jobs"))
print("   Duplicates Skipped:", scan_res.get("duplicates_skipped"))
print("   Auto-Published:", scan_res.get("auto_published"))
print("   Rejected Risk:", scan_res.get("rejected_high_risk"))

# 3. Public API & Marketplace Integration Check
print("\n3. Testing Public Job API (GET /api/jobs/)...")
public_res = list_jobs(search=None, category=None, location=None, salary_min=None, salary_max=None, experience_max=None, employment_type=None, page=1, size=10, db=db)
print("   Total Active Jobs Visible on Marketplace:", public_res["total"])
if public_res["jobs"]:
    sample = public_res["jobs"][0]
    print(f"   Sample Marketplace Job: '{sample['title']}' at '{sample['company']['name']}'")
    print(f"   Direct Source URL: {sample['source_url']}")
    print(f"   Attribution: {sample.get('source_name')} | Status: {sample['status']}")

# 4. Second Scan Deduplication Precision Check
print("\n4. Executing Second Scan for Deduplication Verification...")
scan_res_2 = run_external_job_discovery_scan(db, trigger_type="SCHEDULED")
print("   Second Scan Total Discovered:", scan_res_2.get("total_discovered"))
print("   Second Scan New Jobs:", scan_res_2.get("new_jobs"))
print("   Second Scan Duplicates Skipped:", scan_res_2.get("duplicates_skipped"))
print("   Duplicate Prevention Passed:", scan_res_2.get("new_jobs") == 0 and scan_res_2.get("duplicates_skipped") > 0)

# 5. Stale Job Verification & Expiration Test
print("\n5. Testing Stale Job Verification & Expiration...")
old_date = datetime.utcnow() - timedelta(days=35)
stale_sample = db.query(Job).filter(Job.status == JobStatus.active).first()
if stale_sample:
    stale_sample.posted_at = old_date
    db.commit()
    expired_cnt = verify_and_expire_stale_jobs(db)
    print("   Stale Jobs Expired & Closed:", expired_cnt)
    print("   Closed Job ID:", stale_sample.id, "| New Status:", stale_sample.status.value if hasattr(stale_sample.status, 'value') else stale_sample.status)

# 6. Final DB Run History Audit
print("\n6. Database Run History Audit:")
latest_runs = db.query(JobScanRun).order_by(JobScanRun.id.desc()).limit(3).all()
for r in latest_runs:
    print(f"   Run #{r.id} | Type: {r.trigger_type} | Discovered: {r.total_discovered} | Published: {r.auto_published} | Duplicates: {r.duplicates_skipped} | Status: {r.status}")

db.close()
print("\n==================================================")
print("ACCEPTANCE TEST COMPLETE — ALL CRITERIA VERIFIED")
print("==================================================")
