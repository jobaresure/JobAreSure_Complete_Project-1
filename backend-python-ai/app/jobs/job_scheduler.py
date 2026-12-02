import os
import threading
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from ..database.database import SessionLocal
from ..database.models import JobScanRun, JobSource
from .job_discovery_agent import run_external_job_discovery_scan, verify_and_expire_stale_jobs

scheduler = BackgroundScheduler()

def scheduled_job_scan_task():
    """Background task executed automatically by APScheduler."""
    start_time = datetime.utcnow()
    print(f"[SCHEDULER] [{start_time.strftime('%Y-%m-%d %H:%M:%S UTC')}] === Starting External Job Discovery Scan ===")
    db: Session = SessionLocal()
    try:
        res = run_external_job_discovery_scan(db, trigger_type="SCHEDULED")
        
        job_entry = scheduler.get_job("job_discovery_scan_job") if scheduler.running else None
        next_run = job_entry.next_run_time.strftime('%Y-%m-%d %H:%M:%S UTC') if job_entry and job_entry.next_run_time else "N/A"
        
        if res.get("status") == "skipped":
            print(f"[SCHEDULER] [{datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}] Scan skipped: {res.get('message')}. Next run: {next_run}")
        elif res.get("status") == "error":
            print(f"[SCHEDULER] [{datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}] Scan failed with error: {res.get('message')}. Next run: {next_run}")
        else:
            print(
                f"[SCHEDULER] [{datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}] === Scan Completed Successfully ===\n"
                f"  - Run ID: {res.get('run_id')}\n"
                f"  - Sources Scanned: {res.get('sources_scanned', 0)}\n"
                f"  - Total Discovered: {res.get('total_discovered', 0)}\n"
                f"  - New Jobs Saved: {res.get('new_jobs', 0)}\n"
                f"  - Duplicates Skipped: {res.get('duplicates_skipped', 0)}\n"
                f"  - Auto Published: {res.get('auto_published', 0)}\n"
                f"  - Pending Review: {res.get('pending_admin_review', 0)}\n"
                f"  - High Risk Rejected: {res.get('rejected_high_risk', 0)}\n"
                f"  - Errors: {res.get('error_count', 0)}\n"
                f"  - Next Scheduled Run: {next_run}"
            )
    except Exception as e:
        print(f"[SCHEDULER] [{datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}] Uncaught exception during scheduled scan: {e}")
    finally:
        db.close()


def trigger_initial_startup_scan():
    """Trigger an initial discovery scan shortly after server boot."""
    print("[SCHEDULER] Triggering initial startup discovery scan...")
    scheduled_job_scan_task()


def start_scheduler():
    """Start APScheduler background job daemon and run initial startup scan."""
    raw_interval = os.getenv("JOB_DISCOVERY_INTERVAL_MINUTES", "60")
    try:
        interval_minutes = int(raw_interval)
    except ValueError:
        print(f"[SCHEDULER] Invalid JOB_DISCOVERY_INTERVAL_MINUTES='{raw_interval}'. Defaulting to 60 minutes.")
        interval_minutes = 60

    if not scheduler.running:
        scheduler.add_job(
            scheduled_job_scan_task,
            trigger="interval",
            minutes=interval_minutes,
            id="job_discovery_scan_job",
            replace_existing=True
        )
        scheduler.start()
        job_entry = scheduler.get_job("job_discovery_scan_job")
        next_run = job_entry.next_run_time.strftime('%Y-%m-%d %H:%M:%S UTC') if job_entry and job_entry.next_run_time else "N/A"
        print(f"[SCHEDULER] APScheduler daemon started. Scanning active every {interval_minutes} minutes. First scheduled interval run: {next_run}")

        # Run initial scan in a background thread upon startup so server boot isn't blocked
        startup_thread = threading.Thread(target=trigger_initial_startup_scan, daemon=True)
        startup_thread.start()
    else:
        print("[SCHEDULER] Scheduler is already running. Skipping duplicate initialization.")


def shutdown_scheduler():
    """Gracefully shutdown APScheduler."""
    if scheduler.running:
        scheduler.shutdown()
        print("[SCHEDULER] APScheduler daemon shutdown successfully.")


def get_scheduler_status(db: Session) -> dict:
    """Retrieve detailed scheduler state, per-source health, and latest run metrics."""
    interval_minutes = int(os.getenv("JOB_DISCOVERY_INTERVAL_MINUTES", "60"))
    is_running = scheduler.running if scheduler else False

    latest_run = db.query(JobScanRun).order_by(JobScanRun.id.desc()).first()
    all_sources = db.query(JobSource).order_by(JobSource.id.asc()).all()

    job_entry = scheduler.get_job("job_discovery_scan_job") if is_running else None
    next_run_time = job_entry.next_run_time.isoformat() if job_entry and job_entry.next_run_time else None

    sources_list = [
        {
            "id": s.id,
            "name": s.name,
            "source_type": s.source_type,
            "base_url": s.base_url,
            "enabled": s.enabled,
            "policy": getattr(s, "policy", "AUTO_PUBLISH_ALLOWED"),
            "attribution_name": getattr(s, "attribution_name", s.name),
            "attribution_url": getattr(s, "attribution_url", s.base_url),
            "status": "HEALTHY" if s.status == "ACTIVE" else "ERROR",
            "last_scanned_at": str(s.last_scanned_at) if s.last_scanned_at else None,
            "last_success_at": str(s.last_success_at) if getattr(s, "last_success_at", None) else None,
            "last_error_at": str(s.last_error_at) if getattr(s, "last_error_at", None) else None,
            "last_error": getattr(s, "last_error", s.error_message),
            "total_jobs_seen": getattr(s, "total_jobs_seen", 0) or 0,
            "total_jobs_published": getattr(s, "total_jobs_published", 0) or 0,
            "scan_interval_minutes": s.scan_interval_minutes,
        }
        for s in all_sources
    ]

    return {
        "service_status": "ONLINE",
        "scheduler_status": "ENABLED" if is_running else "DISABLED",
        "scan_interval_minutes": interval_minutes,
        "last_scan_time": str(latest_run.start_time) if latest_run and latest_run.start_time else None,
        "next_scan_time": next_run_time,
        "enabled_sources_count": sum(1 for s in all_sources if s.enabled),
        "sources": sources_list,
        "latest_run": {
            "id": latest_run.id,
            "trigger_type": latest_run.trigger_type,
            "status": latest_run.status,
            "sources_scanned": latest_run.sources_scanned,
            "total_discovered": latest_run.total_discovered,
            "new_jobs": latest_run.new_jobs,
            "duplicates_skipped": latest_run.duplicates_skipped,
            "auto_published": latest_run.auto_published,
            "pending_admin_review": latest_run.pending_admin_review,
            "rejected_high_risk": latest_run.rejected_high_risk,
            "expired_count": getattr(latest_run, "expired_count", 0) or 0,
            "error_count": latest_run.error_count,
            "start_time": str(latest_run.start_time) if latest_run.start_time else None,
            "end_time": str(latest_run.end_time) if latest_run.end_time else None,
        } if latest_run else None
    }
