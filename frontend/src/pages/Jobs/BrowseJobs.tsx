import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Search, MapPin, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { JobCard } from '../../components/JobCard';
import { JobCardSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { useDebounce } from '../../hooks/useDebounce';
import { jobService } from '../../services/jobService';
import { JobType, WorkMode } from '../../types';
import { JOB_TYPE_LABELS, WORK_MODE_LABELS } from '../../utils';

const JOB_TYPES: JobType[] = ['full_time', 'part_time', 'contract', 'internship'];
const WORK_MODES: WorkMode[] = ['remote', 'hybrid', 'onsite'];

export function BrowseJobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const { isSaved, toggleSave } = useSavedJobs();

  // Filter state
  const [keyword, setKeyword] = useState(searchParams.get('keyword') ?? '');
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [jobType, setJobType] = useState<JobType | ''>('' );
  const [workMode, setWorkMode] = useState<WorkMode | ''>('');
  const [page, setPage] = useState(0);

  const debouncedKeyword = useDebounce(keyword, 400);
  const debouncedLocation = useDebounce(location, 400);

  // Sync URL params
  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedKeyword) params.keyword = debouncedKeyword;
    if (debouncedLocation) params.location = debouncedLocation;
    if (jobType) params.jobType = jobType;
    if (workMode) params.workMode = workMode;
    setSearchParams(params);
    setPage(0);
  }, [debouncedKeyword, debouncedLocation, jobType, workMode]);

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', debouncedKeyword, debouncedLocation, jobType, workMode, page],
    queryFn: () =>
      jobService.searchJobs({
        keyword: debouncedKeyword || undefined,
        location: debouncedLocation || undefined,
        jobType: jobType || undefined,
        workMode: workMode || undefined,
        page,
        size: 12,
      }),
  });

  const clearFilters = () => {
    setKeyword(''); setLocation(''); setJobType(''); setWorkMode(''); setPage(0);
  };

  const hasFilters = !!(keyword || location || jobType || workMode);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-foreground)' }}>
            Browse Jobs {data && <span className="text-base font-normal" style={{ color: 'var(--color-muted-foreground)' }}>({data.totalElements} results)</span>}
          </h1>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Keyword */}
            <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border" style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} />
              <input
                id="jobs-search-keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, skills, keyword…"
                className="flex-1 bg-transparent text-sm outline-none"
                style={{ color: 'var(--color-foreground)' }}
              />
              {keyword && <button onClick={() => setKeyword('')}><X className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} /></button>}
            </div>

            {/* Location */}
            <div className="sm:w-52 flex items-center gap-2 px-4 py-3 rounded-xl border" style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
              <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} />
              <input
                id="jobs-search-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location…"
                className="flex-1 bg-transparent text-sm outline-none"
                style={{ color: 'var(--color-foreground)' }}
              />
              {location && <button onClick={() => setLocation('')}><X className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} /></button>}
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
              style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {hasFilters && <span className="w-2 h-2 rounded-full bg-blue-600" />}
            </button>
          </div>

          {/* Filters panel */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 p-4 rounded-xl border"
              style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex flex-wrap gap-4 items-end">
                {/* Job type */}
                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--color-muted-foreground)' }}>Job Type</label>
                  <div className="flex flex-wrap gap-2">
                    {JOB_TYPES.map((type) => (
                      <button
                        key={type}
                        id={`filter-type-${type}`}
                        onClick={() => setJobType(jobType === type ? '' : type)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          jobType === type
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'hover:border-blue-500'
                        }`}
                        style={jobType !== type ? { borderColor: 'var(--color-border)', color: 'var(--color-foreground)' } : {}}
                      >
                        {JOB_TYPE_LABELS[type]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Work mode */}
                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--color-muted-foreground)' }}>Work Mode</label>
                  <div className="flex flex-wrap gap-2">
                    {WORK_MODES.map((mode) => (
                      <button
                        key={mode}
                        id={`filter-mode-${mode}`}
                        onClick={() => setWorkMode(workMode === mode ? '' : mode)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          workMode === mode
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'hover:border-blue-500'
                        }`}
                        style={workMode !== mode ? { borderColor: 'var(--color-border)', color: 'var(--color-foreground)' } : {}}
                      >
                        {WORK_MODE_LABELS[mode]}
                      </button>
                    ))}
                  </div>
                </div>

                {hasFilters && (
                  <button onClick={clearFilters} className="flex items-center gap-1.5 text-xs text-red-500 hover:underline ml-auto">
                    <X className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <JobCardSkeleton key={i} />)}
          </div>
        ) : !data?.content.length ? (
          <EmptyState type="search" action={
            hasFilters ? <button onClick={clearFilters} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary">Clear Filters</button> : undefined
          } />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.content.map((job, i) => (
                <JobCard key={job.publicId} job={job} isSaved={isSaved(job.publicId)} onToggleSave={toggleSave} index={i} />
              ))}
            </div>

            {/* Pagination */}
            {data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                  Page {page + 1} of {data.totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
                  disabled={page >= data.totalPages - 1}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
