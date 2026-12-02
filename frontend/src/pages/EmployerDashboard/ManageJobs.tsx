import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { Edit, Trash2, Eye, ChevronLeft, ChevronRight, ToggleLeft, ToggleRight, Users, Sparkles, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import { recruiterAiService, MatchedApplicant } from '../../services/recruiterAiService';
import { EmptyState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS, timeAgo, getErrorMessage, JOB_TYPE_LABELS } from '../../utils';
import { ApplicationStatus, JobStatus } from '../../types';

// ── Manage Jobs ────────────────────────────────────────────────────────────────
export function ManageJobs() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['employer-jobs', page],
    queryFn: () => jobService.listJobs({ page, size: 10 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ publicId, status }: { publicId: string; status: JobStatus }) =>
      jobService.patchJobStatus(publicId, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employer-jobs'] }); toast.success('Job status updated!'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: jobService.deleteJob,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employer-jobs'] }); toast.success('Job deleted!'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Manage Jobs</h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{jobs?.totalElements ?? 0} total listings</p>
        </div>
        <Link to="/dashboard/employer/create-job" className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90">
          + Post Job
        </Link>
      </div>

      {isLoading ? <TableSkeleton /> : !jobs?.content.length ? (
        <EmptyState type="jobs" title="No jobs posted" action={<Link to="/dashboard/employer/create-job" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary">Post First Job</Link>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  {['Job Title', 'Type', 'Applicants', 'Status', 'Posted', 'Actions'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold uppercase tracking-wide px-4 py-3" style={{ color: 'var(--color-muted-foreground)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.content.map((job, i) => (
                  <motion.tr
                    key={job.publicId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b transition-colors hover:bg-blue-50/30 dark:hover:bg-blue-900/10"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>{job.jobTitle}</p>
                      {job.location && <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{job.location}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{JOB_TYPE_LABELS[job.jobType]}</td>
                    <td className="px-4 py-3">
                      <Link to={`/dashboard/employer/applicants?job=${job.publicId}`} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                        <Users className="w-3.5 h-3.5" /> {job.totalApplications}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        job.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : job.status === 'draft' ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                      }`}>{job.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{timeAgo(job.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link to={`/jobs/${job.publicId}`} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" style={{ color: 'var(--color-muted-foreground)' }}><Eye className="w-4 h-4" /></Link>
                        {job.status === 'active' ? (
                          <button onClick={() => statusMutation.mutate({ publicId: job.publicId, status: 'paused' })} className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors text-amber-600" title="Pause"><ToggleRight className="w-4 h-4" /></button>
                        ) : job.status === 'draft' || job.status === 'paused' ? (
                          <button onClick={() => statusMutation.mutate({ publicId: job.publicId, status: 'active' })} className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors text-green-600" title="Activate"><ToggleLeft className="w-4 h-4" /></button>
                        ) : null}
                        <button onClick={() => { if (confirm('Delete this job?')) deleteMutation.mutate(job.publicId); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          {jobs.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="flex items-center gap-1 text-sm disabled:opacity-40" style={{ color: 'var(--color-muted-foreground)' }}>
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Page {page + 1} of {jobs.totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(jobs.totalPages - 1, p + 1))} disabled={page >= jobs.totalPages - 1} className="flex items-center gap-1 text-sm disabled:opacity-40" style={{ color: 'var(--color-muted-foreground)' }}>
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── View Applicants with AI Candidate Matching ─────────────────────────────────
const STATUS_ACTIONS: { from: ApplicationStatus; to: ApplicationStatus; label: string; color: string }[] = [
  { from: 'applied', to: 'reviewing', label: 'Start Review', color: 'text-blue-600' },
  { from: 'reviewing', to: 'shortlisted', label: 'Shortlist', color: 'text-purple-600' },
  { from: 'shortlisted', to: 'interview', label: 'Schedule Interview', color: 'text-indigo-600' },
  { from: 'interview', to: 'offered', label: 'Extend Offer', color: 'text-green-600' },
  { from: 'interview', to: 'rejected', label: 'Reject', color: 'text-red-500' },
  { from: 'shortlisted', to: 'rejected', label: 'Reject', color: 'text-red-500' },
  { from: 'reviewing', to: 'rejected', label: 'Reject', color: 'text-red-500' },
];

export function ViewApplicants() {
  const [searchParams] = useSearchParams();
  const jobPublicId = searchParams.get('job');
  const qc = useQueryClient();
  const [selectedMatch, setSelectedMatch] = useState<MatchedApplicant | null>(null);

  const { data: matchedApps, isLoading } = useQuery({
    queryKey: ['job-matched-applications', jobPublicId],
    queryFn: () => jobPublicId ? recruiterAiService.getMatchedCandidates(Number(jobPublicId)) : Promise.resolve([]),
    enabled: !!jobPublicId && !isNaN(Number(jobPublicId)),
  });

  const { data: legacyApps } = useQuery({
    queryKey: ['job-applications', jobPublicId],
    queryFn: () => jobPublicId ? applicationService.getJobApplications(jobPublicId, { page: 0, size: 50 }) : Promise.resolve(null),
    enabled: !!jobPublicId,
  });

  const { data: jobs } = useQuery({ queryKey: ['employer-jobs'], queryFn: () => jobService.listJobs({ page: 0, size: 100 }) });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      applicationService.updateApplicationStatus(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['job-applications'] });
      qc.invalidateQueries({ queryKey: ['job-matched-applications'] });
      toast.success('Status updated!');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const currentJob = jobs?.content.find((j) => j.publicId === jobPublicId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>
          Applicants {currentJob && <span className="text-base font-normal" style={{ color: 'var(--color-muted-foreground)' }}>— {currentJob.jobTitle}</span>}
        </h1>
        {!jobPublicId && (
          <div className="mt-3">
            <p className="text-sm mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Select a job to view applicants with AI Candidate Matching:</p>
            <div className="flex flex-wrap gap-2">
              {jobs?.content.map((job) => (
                <Link key={job.publicId} to={`/dashboard/employer/applicants?job=${job.publicId}`}
                  className="px-3 py-1.5 rounded-lg text-sm border transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                  {job.jobTitle} ({job.totalApplications})
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {jobPublicId && (
        isLoading ? <TableSkeleton /> : (matchedApps && matchedApps.length > 0) ? (
          <div className="space-y-3">
            {matchedApps.map((app, i) => {
              const actions = STATUS_ACTIONS.filter((a) => a.from === (app.status as ApplicationStatus));
              const match = app.ai_match;
              return (
                <motion.div key={app.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <p className="font-semibold text-sm" style={{ color: 'var(--color-foreground)' }}>{app.applicant.name}</p>
                        {match && (
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                            match.match_score >= 80 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            match.match_score >= 60 ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                            'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}>
                            <Sparkles className="w-3 h-3" />
                            {match.match_score}% AI Match
                          </span>
                        )}
                      </div>

                      <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                        Applied {timeAgo(app.applied_at || '')} • {app.applicant.experience_years || 0} years exp • {app.applicant.location || 'Location not specified'}
                      </p>

                      {/* Skill badges */}
                      {match && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {match.matched_skills.map((sk) => (
                            <span key={sk} className="px-2 py-0.5 rounded text-[11px] bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
                              ✓ {sk}
                            </span>
                          ))}
                          {match.missing_skills.map((sk) => (
                            <span key={sk} className="px-2 py-0.5 rounded text-[11px] bg-rose-950/40 text-rose-300 border border-rose-800/30">
                              ✗ {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {app.cover_letter && (
                        <p className="text-xs line-clamp-2 italic text-gray-400">"{app.cover_letter}"</p>
                      )}

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedMatch(app)}
                          className="text-xs text-blue-400 hover:underline flex items-center gap-1 font-medium"
                        >
                          <Info className="w-3.5 h-3.5" /> View AI Match Breakdown
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${APPLICATION_STATUS_COLORS[app.status as ApplicationStatus] || 'bg-gray-800 text-gray-300'}`}>
                        {APPLICATION_STATUS_LABELS[app.status as ApplicationStatus] || app.status}
                      </span>
                      <div className="flex gap-1.5 flex-wrap justify-end">
                        {actions.map((action) => (
                          <button
                            key={`${action.from}-${action.to}`}
                            onClick={() => statusMutation.mutate({ id: String(app.id), status: action.to })}
                            disabled={statusMutation.isPending}
                            className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors hover:opacity-80 ${action.color}`}
                            style={{ borderColor: 'var(--color-border)' }}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : legacyApps?.content?.length ? (
          <div className="space-y-3">
            {legacyApps.content.map((app, i) => {
              const actions = STATUS_ACTIONS.filter((a) => a.from === app.status);
              return (
                <motion.div key={app.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-foreground)' }}>{app.applicantName}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>Applied {timeAgo(app.appliedAt)}</p>
                      {app.coverLetter && (
                        <p className="text-xs mt-2 line-clamp-2" style={{ color: 'var(--color-foreground)' }}>{app.coverLetter}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${APPLICATION_STATUS_COLORS[app.status]}`}>
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                      <div className="flex gap-1.5 flex-wrap justify-end">
                        {actions.map((action) => (
                          <button
                            key={`${action.from}-${action.to}`}
                            onClick={() => statusMutation.mutate({ id: app.id, status: action.to })}
                            disabled={statusMutation.isPending}
                            className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors hover:opacity-80 ${action.color}`}
                            style={{ borderColor: 'var(--color-border)' }}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState type="applications" title="No applications yet" description="Applications will appear here once candidates apply." />
        )
      )}

      {/* AI Match Breakdown Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="card p-6 max-w-xl w-full space-y-4">
            <div className="flex items-center justify-between border-b pb-3 border-gray-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base text-white">AI Candidate Match Breakdown — {selectedMatch.applicant.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedMatch(null)} className="p-1 rounded text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 bg-blue-950/40 p-4 rounded-xl border border-blue-500/30">
              <div className="text-3xl font-black text-blue-400">{selectedMatch.ai_match.match_score}%</div>
              <div>
                <p className="text-xs text-blue-300 font-semibold uppercase tracking-wide">Overall Compatibility</p>
                <p className="text-xs text-gray-300">{selectedMatch.ai_match.explanation}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-bold text-gray-300 mb-1">Matched Skills:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMatch.ai_match.matched_skills.map((s) => (
                    <span key={s} className="px-2 py-1 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/50">
                      ✓ {s}
                    </span>
                  ))}
                </div>
              </div>

              {selectedMatch.ai_match.missing_skills.length > 0 && (
                <div>
                  <h4 className="font-bold text-gray-300 mb-1">Missing Skills / Keywords:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMatch.ai_match.missing_skills.map((s) => (
                      <span key={s} className="px-2 py-1 rounded bg-rose-950/60 text-rose-300 border border-rose-800/40">
                        ✗ {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-bold text-gray-300 mb-1">Relevant Experience Summary:</h4>
                <p className="p-2.5 rounded bg-gray-900 border border-gray-800 text-gray-300">{selectedMatch.ai_match.relevant_experience}</p>
              </div>

              <div>
                <h4 className="font-bold text-gray-300 mb-1">Potential Gaps:</h4>
                <p className="p-2.5 rounded bg-gray-900 border border-gray-800 text-amber-300/90">{selectedMatch.ai_match.potential_gaps}</p>
              </div>

              <div className="p-3 rounded-lg bg-gray-800/50 text-[11px] text-gray-400">
                ⚠️ <strong>Note:</strong> AI candidate matching is an assistive tool to help recruiters evaluate applicants faster. Hiring decisions are always made by human recruiters.
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export function EmployerAnalytics() {
  const { data: jobs } = useQuery({ queryKey: ['employer-jobs'], queryFn: () => jobService.listJobs({ page: 0, size: 100 }) });
  const totalApplications = jobs?.content.reduce((sum, j) => sum + j.totalApplications, 0) ?? 0;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Analytics</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5 text-center">
          <p className="text-3xl font-black text-blue-600">{jobs?.totalElements ?? 0}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>Total Jobs Posted</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-3xl font-black text-green-600">{totalApplications}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>Total Applications</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-3xl font-black text-purple-600">{jobs?.content.filter((j) => j.status === 'active').length ?? 0}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>Active Listings</p>
        </div>
      </div>
    </div>
  );
}

// ── Employer Settings ──────────────────────────────────────────────────────────
export function EmployerSettings() {
  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Settings</h1>
      <div className="card p-5">
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Employer settings and preferences will appear here.</p>
      </div>
    </div>
  );
}
