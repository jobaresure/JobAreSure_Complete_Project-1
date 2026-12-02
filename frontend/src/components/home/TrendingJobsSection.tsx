import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingUp, ArrowRight } from 'lucide-react';
import { JobCard } from '../JobCard';
import { JobCardSkeleton } from '../LoadingSkeleton';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { jobService } from '../../services/jobService';

export const TrendingJobsSection: React.FC = () => {
  const { isSaved, toggleSave } = useSavedJobs();

  const { data: jobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['featured-jobs'],
    queryFn: () => jobService.listJobs({ page: 0, size: 6, sortBy: 'createdAt', sortDir: 'desc' }),
  });

  return (
    <section className="jobs-section py-20 px-4 relative z-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 mb-3">
              <TrendingUp className="w-3.5 h-3.5" />
              Hot Opportunities
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
              Trending opportunities
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>
              Find roles that match where your career is heading.
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors group self-start sm:self-auto"
          >
            View all jobs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {jobsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {jobsData?.content.map((job, i) => (
              <motion.div
                key={job.publicId}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <JobCard job={job} isSaved={isSaved(job.publicId)} onToggleSave={toggleSave} index={i} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="text-center mt-10">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm text-white gradient-primary shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/35"
          >
            Explore All Opportunities <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};
