import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { CheckCircle, XCircle, Clock, Eye, BarChart2, Briefcase, ShieldCheck } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { jobService } from '../../services/jobService';
import { StatCard } from '../../components/StatCard';
import { StatCardSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { VerificationStatus, VerificationResponse } from '../../types';
import { formatDate, timeAgo, getErrorMessage } from '../../utils';

// ── Admin Overview ─────────────────────────────────────────────────────────────
export function AdminOverview() {
  const { data: verifications, isLoading: vLoading } = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: () => adminService.listVerifications({ page: 0, size: 100 }),
  });
  const { data: jobs, isLoading: jLoading } = useQuery({
    queryKey: ['admin-jobs'],
    queryFn: () => jobService.listJobs({ page: 0, size: 10 }),
  });

  const pending = verifications?.content.filter((v) => v.status === 'PENDING').length ?? 0;
  const approved = verifications?.content.filter((v) => v.status === 'APPROVED').length ?? 0;
  const rejected = verifications?.content.filter((v) => v.status === 'REJECTED').length ?? 0;

  const stats = [
    { title: 'Pending Reviews', value: pending, icon: <Clock />, gradient: 'bg-gradient-to-r from-amber-500 to-orange-500' },
    { title: 'Approved', value: approved, icon: <CheckCircle />, gradient: 'bg-gradient-to-r from-green-500 to-emerald-600' },
    { title: 'Rejected', value: rejected, icon: <XCircle />, gradient: 'bg-gradient-to-r from-red-500 to-rose-600' },
    { title: 'Total Jobs', value: jobs?.totalElements ?? '—', icon: <Briefcase />, gradient: 'gradient-primary' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Admin Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Platform-wide management and verification</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {(vLoading || jLoading)
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : stats.map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <StatCard {...s} />
              </motion.div>
            ))}
      </div>

      {/* Pending verifications */}
      <div className="card p-5">
        <h2 className="font-semibold mb-4" style={{ color: 'var(--color-foreground)' }}>Pending Verifications</h2>
        {pending === 0 ? (
          <EmptyState type="generic" title="All caught up!" description="No pending verification requests." />
        ) : (
          <div className="space-y-2">
            {verifications?.content.filter((v) => v.status === 'PENDING').slice(0, 5).map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 p-3 rounded-xl" style={{ background: 'var(--color-muted)' }}>
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>{v.type} Verification</p>
                  <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{v.documentType} · {timeAgo(v.submittedAt)}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Pending</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Verification Queue ─────────────────────────────────────────────────────────
function VerificationQueue({ filter }: { filter?: VerificationStatus }) {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-verifications', filter, page],
    queryFn: () => adminService.listVerifications({ status: filter, page, size: 15 }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, decision, reviewNotes }: { id: string; decision: VerificationStatus; reviewNotes?: string }) =>
      adminService.reviewVerification(id, { decision, reviewNotes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-verifications'] });
      toast.success('Verification reviewed!');
      setSelectedId(null);
      setNotes('');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const STATUS_STYLE: Record<VerificationStatus, string> = {
    PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    REJECTED: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    RESUBMIT_REQUIRED: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  };

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="card p-4 h-20 shimmer" />)}</div>
      ) : !data?.content.length ? (
        <EmptyState type="generic" title="No verifications" description="Nothing to show here." />
      ) : (
        data.content.map((v, i) => (
          <motion.div key={v.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--color-foreground)' }}>{v.type} Verification</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>
                  {v.documentType} {v.documentNumberMasked && `· ${v.documentNumberMasked}`} · Submitted {timeAgo(v.submittedAt)}
                </p>
                <a href={v.documentUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
                  View Document ↗
                </a>
                {v.reviewNotes && (
                  <p className="text-xs mt-2 italic" style={{ color: 'var(--color-muted-foreground)' }}>Notes: {v.reviewNotes}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLE[v.status]}`}>{v.status}</span>
                {v.status === 'PENDING' && (
                  selectedId === v.id ? (
                    <div className="space-y-2 w-56">
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        placeholder="Review notes (optional)…"
                        className="w-full px-3 py-2 rounded-lg border text-xs outline-none focus:border-blue-500"
                        style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => reviewMutation.mutate({ id: v.id, decision: 'APPROVED', reviewNotes: notes })}
                          disabled={reviewMutation.isPending}
                          className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white bg-green-600 hover:bg-green-700 transition-colors disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => reviewMutation.mutate({ id: v.id, decision: 'REJECTED', reviewNotes: notes })}
                          disabled={reviewMutation.isPending}
                          className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors disabled:opacity-60"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => reviewMutation.mutate({ id: v.id, decision: 'RESUBMIT_REQUIRED', reviewNotes: notes })}
                          disabled={reviewMutation.isPending}
                          className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-500 hover:bg-purple-600 transition-colors disabled:opacity-60"
                        >
                          Resubmit
                        </button>
                        <button onClick={() => { setSelectedId(null); setNotes(''); }} className="px-2 py-1.5 rounded-lg text-xs border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setSelectedId(v.id)}
                      className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" /> Review
                    </button>
                  )
                )}
              </div>
            </div>
          </motion.div>
        ))
      )}
    </div>
  );
}

export function AdminVerifyCompanies() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Verify Companies</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Review company verification documents</p>
      </div>
      <VerificationQueue filter="PENDING" />
    </div>
  );
}

export function AdminVerifyUsers() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Verify Users</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Review identity verification documents</p>
      </div>
      <VerificationQueue />
    </div>
  );
}

export function AdminManageJobs() {
  const [page, setPage] = useState(0);
  const { data: jobs, isLoading } = useQuery({
    queryKey: ['admin-jobs-list', page],
    queryFn: () => jobService.listJobs({ page, size: 20 }),
  });

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>All Jobs</h1>
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="card p-4 h-16 shimmer" />)}</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Job Title', 'Company', 'Type', 'Status', 'Applications', 'Posted'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold uppercase tracking-wide px-4 py-3" style={{ color: 'var(--color-muted-foreground)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs?.content.map((job) => (
                <tr key={job.publicId} className="border-b hover:bg-blue-50/20 dark:hover:bg-blue-900/10" style={{ borderColor: 'var(--color-border)' }}>
                  <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>{job.jobTitle}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{job.organizationName}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{job.jobType}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${job.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{job.status}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-center" style={{ color: 'var(--color-foreground)' }}>{job.totalApplications}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{timeAgo(job.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminAnalytics() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Platform Analytics</h1>
      <div className="card p-8 text-center">
        <BarChart2 className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--color-muted-foreground)' }} />
        <p className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Analytics coming soon</p>
        <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>Platform-wide charts and reports will appear here.</p>
      </div>
    </div>
  );
}
