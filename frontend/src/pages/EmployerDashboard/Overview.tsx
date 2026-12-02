import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Briefcase, Users, TrendingUp, PlusCircle, ArrowRight, BarChart2, Eye, Trash2, Edit, CheckCircle } from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { StatCardSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { companyProfileService } from '../../services/companyProfileService';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS, timeAgo, getErrorMessage, JOB_TYPE_LABELS } from '../../utils';

// ── Overview ───────────────────────────────────────────────────────────────────
export function EmployerOverview() {
  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ['employer-jobs'],
    queryFn: () => jobService.listJobs({ page: 0, size: 100 }),
  });

  const activeJobs = jobs?.content.filter((j) => j.status === 'active').length ?? 0;
  const draftJobs = jobs?.content.filter((j) => j.status === 'draft').length ?? 0;
  const totalJobs = jobs?.totalElements ?? 0;

  const stats = [
    { title: 'Total Jobs Posted', value: totalJobs, icon: <Briefcase />, gradient: 'gradient-primary' },
    { title: 'Active Listings', value: activeJobs, icon: <CheckCircle />, gradient: 'bg-gradient-to-r from-green-500 to-emerald-600' },
    { title: 'Draft Jobs', value: draftJobs, icon: <Edit />, gradient: 'bg-gradient-to-r from-amber-500 to-orange-500' },
    { title: 'Analytics', value: '—', icon: <BarChart2 />, gradient: 'bg-gradient-to-r from-purple-500 to-violet-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>Employer Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Manage your jobs and applicants</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {jobsLoading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : stats.map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <StatCard {...s} />
              </motion.div>
            ))}
      </div>

      {/* Recent jobs */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Your Job Listings</h2>
          <Link to="/dashboard/employer/jobs" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            Manage all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {!jobs?.content.length ? (
          <EmptyState type="jobs" title="No jobs posted yet" description="Post your first job to start receiving applications." action={
            <Link to="/dashboard/employer/create-job" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary">Post a Job</Link>
          } />
        ) : (
          <div className="space-y-3">
            {jobs.content.slice(0, 5).map((job) => (
              <div key={job.publicId} className="flex items-center justify-between gap-4 p-3 rounded-xl" style={{ background: 'var(--color-muted)' }}>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--color-foreground)' }}>{job.jobTitle}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>
                    {JOB_TYPE_LABELS[job.jobType]} · {job.totalApplications} applicants · {timeAgo(job.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    job.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : job.status === 'draft' ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                    : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                  }`}>{job.status}</span>
                  <Link to={`/dashboard/employer/applicants?job=${job.publicId}`} className="text-xs text-blue-600 hover:underline">
                    View Applicants
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Post a New Job', to: '/dashboard/employer/create-job', icon: '📋', desc: 'Reach thousands of candidates' },
          { label: 'View Applicants', to: '/dashboard/employer/applicants', icon: '👥', desc: 'Review your pipeline' },
          { label: 'Company Profile', to: '/dashboard/employer/company', icon: '🏢', desc: 'Keep your profile updated' },
        ].map(({ label, to, icon, desc }) => (
          <Link key={label} to={to} className="card p-4 hover:shadow-elevated transition-all group">
            <span className="text-2xl mb-2 block">{icon}</span>
            <p className="text-sm font-medium group-hover:text-blue-600 transition-colors" style={{ color: 'var(--color-foreground)' }}>{label}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
