import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Briefcase, CheckSquare, Star, TrendingUp, FileText, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatCard } from '../../components/StatCard';
import { StatCardSkeleton } from '../../components/LoadingSkeleton';
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS, timeAgo } from '../../utils';
import { applicationService } from '../../services/applicationService';
import { useSavedJobs } from '../../hooks/useSavedJobs';

export function SeekerOverview() {
  const { savedJobIds } = useSavedJobs();

  const { data: applications, isLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => applicationService.getMyApplications(),
  });

  const stats = [
    { title: 'Total Applications', value: applications?.length ?? 0, icon: <CheckSquare />, gradient: 'gradient-primary' },
    { title: 'Saved Jobs', value: savedJobIds.length, icon: <Star />, gradient: 'bg-gradient-to-r from-amber-500 to-orange-500' },
    { title: 'In Review', value: applications?.filter((a) => a.status === 'reviewing').length ?? 0, icon: <Clock />, gradient: 'bg-gradient-to-r from-purple-500 to-violet-600' },
    { title: 'Interviews', value: applications?.filter((a) => a.status === 'interview').length ?? 0, icon: <TrendingUp />, gradient: 'bg-gradient-to-r from-green-500 to-emerald-600' },
  ];

  const recentApps = applications?.slice(0, 5) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>Dashboard Overview</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Track your job search progress</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : stats.map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <StatCard {...s} />
              </motion.div>
            ))}
      </div>

      {/* Recent applications */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Recent Applications</h2>
          <Link to="/dashboard/seeker/applications" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {recentApps.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--color-muted-foreground)' }} />
            <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>No applications yet</p>
            <Link to="/jobs" className="mt-3 inline-block text-xs text-blue-600 hover:underline">Browse Jobs →</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentApps.map((app) => (
              <div key={app.id} className="flex items-center justify-between gap-3 p-3 rounded-xl" style={{ background: 'var(--color-muted)' }}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {app.jobTitle.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--color-foreground)' }}>{app.jobTitle}</p>
                    <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{timeAgo(app.appliedAt)}</p>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium shrink-0 ${APPLICATION_STATUS_COLORS[app.status]}`}>
                  {APPLICATION_STATUS_LABELS[app.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Complete Your Profile', desc: 'Improve visibility to employers', to: '/dashboard/seeker/profile', icon: '👤' },
          { label: 'Browse Jobs', desc: 'Find your next opportunity', to: '/jobs', icon: '🔍' },
          { label: 'Add Skills', desc: 'Stand out to recruiters', to: '/dashboard/seeker/skills', icon: '⭐' },
        ].map(({ label, desc, to, icon }) => (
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
