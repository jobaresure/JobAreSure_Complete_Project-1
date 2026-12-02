import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Banknote, Clock, Briefcase } from 'lucide-react';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { jobService } from '../../services/jobService';
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS, formatSalaryRange, timeAgo, JOB_TYPE_LABELS, WORK_MODE_LABELS } from '../../utils';
import { applicationService } from '../../services/applicationService';
import { EmptyState } from '../../components/EmptyState';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { getErrorMessage } from '../../utils';

// ── Applications Page ──────────────────────────────────────────────────────────
export function SeekerApplications() {
  const qc = useQueryClient();
  const { data: applications, isLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: applicationService.getMyApplications,
  });

  const withdrawMutation = useMutation({
    mutationFn: applicationService.withdrawApplication,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-applications'] }); toast.success('Application withdrawn'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>My Applications</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{applications?.length ?? 0} total applications</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-4 h-20 shimmer" />)}</div>
      ) : !applications?.length ? (
        <EmptyState type="applications" action={<Link to="/jobs" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary">Browse Jobs</Link>} />
      ) : (
        <div className="space-y-3">
          {applications.map((app, i) => (
            <motion.div key={app.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <div className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {app.jobTitle.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: 'var(--color-foreground)' }}>{app.jobTitle}</p>
                      <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Applied {timeAgo(app.appliedAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${APPLICATION_STATUS_COLORS[app.status]}`}>
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </span>
                    {(app.status === 'applied' || app.status === 'reviewing') && (
                      <button
                        onClick={() => { if (confirm('Withdraw this application?')) withdrawMutation.mutate(app.id); }}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Saved Jobs Page ────────────────────────────────────────────────────────────
export function SeekerSavedJobs() {
  const { savedJobIds, toggleSave } = useSavedJobs();
  const { data: firstPage, isLoading } = useQuery({
    queryKey: ['jobs-for-saved'],
    queryFn: () => jobService.listJobs({ page: 0, size: 50 }),
  });

  const savedJobs = firstPage?.content.filter((j) => savedJobIds.includes(j.publicId)) ?? [];

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Saved Jobs</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{savedJobIds.length} saved</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="card p-4 h-24 shimmer" />)}</div>
      ) : !savedJobs.length ? (
        <EmptyState type="jobs" action={<Link to="/jobs" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary">Browse Jobs</Link>} />
      ) : (
        <div className="space-y-3">
          {savedJobs.map((job, i) => (
            <motion.div key={job.publicId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <div className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <Link to={`/jobs/${job.publicId}`} className="flex items-center gap-3 min-w-0 flex-1 group">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {job.organizationName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm group-hover:text-blue-600 transition-colors truncate" style={{ color: 'var(--color-foreground)' }}>{job.jobTitle}</p>
                      <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{job.organizationName}</p>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {job.location && <span className="text-xs flex items-center gap-1" style={{ color: 'var(--color-muted-foreground)' }}><MapPin className="w-3 h-3" />{job.location}</span>}
                        {job.isSalaryVisible && <span className="text-xs flex items-center gap-1" style={{ color: 'var(--color-muted-foreground)' }}><Banknote className="w-3 h-3" />{formatSalaryRange(job.salaryMin, job.salaryMax)}</span>}
                      </div>
                    </div>
                  </Link>
                  <button onClick={() => toggleSave(job.publicId)} className="p-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-blue-600" title="Remove from saved">
                    <Bookmark className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Notifications Page (placeholder) ──────────────────────────────────────────
export function SeekerNotifications() {
  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Notifications</h1>
      <EmptyState type="generic" title="No notifications yet" description="You'll see application updates and messages here." />
    </div>
  );
}

// ── Settings Page ──────────────────────────────────────────────────────────────
export function SeekerSettings() {
  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Account Settings</h1>
      <div className="card p-5 space-y-4">
        <h2 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Email Verification</h2>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Verify your email address to build trust with employers.</p>
        <Link to="/verify-email" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md">
          Verify Email
        </Link>
      </div>
      <div className="card p-5 space-y-4">
        <h2 className="font-semibold text-red-600">Danger Zone</h2>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Permanently delete your account and all data.</p>
        <button className="px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20 transition-colors">
          Delete Account
        </button>
      </div>
    </div>
  );
}
