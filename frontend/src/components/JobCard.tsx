import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Clock, Bookmark, BookmarkCheck, Banknote, Zap, Star } from 'lucide-react';
import { JobListResponse } from '../types';
import { cn, formatSalaryRange, timeAgo, JOB_TYPE_LABELS, WORK_MODE_LABELS } from '../utils';

interface JobCardProps {
  job: JobListResponse;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  index?: number;
}

const TYPE_COLORS: Record<string, string> = {
  full_time: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  part_time: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  contract: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  internship: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

const MODE_COLORS: Record<string, string> = {
  remote: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  hybrid: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  onsite: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export function JobCard({ job, isSaved, onToggleSave, index = 0 }: JobCardProps) {
  const handleSaveClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onToggleSave?.(job.publicId);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Link
        to={`/jobs/${job.publicId}`}
        className="card card-hover block p-5 group"
        style={{ borderColor: 'var(--color-border)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Company avatar */}
            <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-110">
              {job.organizationName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3
                className="font-semibold text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate"
                style={{ color: 'var(--color-foreground)' }}
              >
                {job.jobTitle}
              </h3>
              <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>
                {job.organizationName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {job.verification_status === 'APPROVED' ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                🟢 Verified Company
              </span>
            ) : job.source_type === 'EXTERNAL' ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-950/60 text-blue-400 border border-blue-800/40">
                🔵 Official Source
              </span>
            ) : null}
            {job.isUrgent && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                <Zap className="w-3 h-3" /> Urgent
              </span>
            )}
            {job.isFeatured && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                <Star className="w-3 h-3" /> Featured
              </span>
            )}
            {onToggleSave && (
              <button
                onClick={handleSaveClick}
                className="p-1.5 rounded-lg transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20"
                aria-label={isSaved ? 'Unsave job' : 'Save job'}
              >
                {isSaved ? (
                  <BookmarkCheck className="w-4 h-4 text-blue-600" />
                ) : (
                  <Bookmark className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                )}
              </button>
            )}
          </div>

        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-3">
          <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium', TYPE_COLORS[job.jobType] ?? '')}>
            {JOB_TYPE_LABELS[job.jobType]}
          </span>
          <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium', MODE_COLORS[job.workMode] ?? '')}>
            {WORK_MODE_LABELS[job.workMode]}
          </span>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
          {job.location && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {job.location}
            </span>
          )}
          {job.isSalaryVisible && (
            <span className="flex items-center gap-1">
              <Banknote className="w-3 h-3" />
              {formatSalaryRange(job.salaryMin, job.salaryMax)}
            </span>
          )}
          <span className="flex items-center gap-1 ml-auto">
            <Clock className="w-3 h-3" /> {timeAgo(job.createdAt)}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
