import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { CompanyCard } from '../../components/CompanyCard';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { useDebounce } from '../../hooks/useDebounce';
import { organizationService } from '../../services/organizationService';

export function BrowseOrganizations() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading } = useQuery({
    queryKey: ['organizations', debouncedSearch, page],
    queryFn: () => organizationService.listOrgs({ page, size: 12 }),
  });

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-foreground)' }}>
            Companies Hiring {data && <span className="text-base font-normal" style={{ color: 'var(--color-muted-foreground)' }}>({data.totalElements})</span>}
          </h1>
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl border max-w-md" style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} />
            <input
              id="org-search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search companies…"
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: 'var(--color-foreground)' }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <LoadingSkeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        ) : !data?.content.length ? (
          <EmptyState type="companies" />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.content.map((org, i) => <CompanyCard key={org.id} org={org} index={i} />)}
            </div>
            {data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-8">
                <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Page {page + 1} of {data.totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))} disabled={page >= data.totalPages - 1}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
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

export function OrganizationDetails() {
  const { id } = React.useMemo(() => ({ id: window.location.pathname.split('/').pop()! }), []);

  const { data: org, isLoading } = useQuery({
    queryKey: ['organization', id],
    queryFn: () => organizationService.getOrg(id),
  });

  const { data: jobsData } = useQuery({
    queryKey: ['org-jobs', id],
    queryFn: () =>
      import('../../services/jobService').then((m) =>
        m.jobService.searchJobs({ page: 0, size: 10 })
      ),
    enabled: !!org,
  });

  if (isLoading) return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <LoadingSkeleton className="h-40 rounded-xl" />
        <LoadingSkeleton className="h-24 rounded-xl" />
      </div>
    </PublicLayout>
  );

  if (!org) return (
    <PublicLayout>
      <div className="text-center py-16" style={{ color: 'var(--color-muted-foreground)' }}>Organization not found.</div>
    </PublicLayout>
  );

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="card p-6 mb-6">
            <div className="flex items-start gap-5">
              <div className="w-20 h-20 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden" style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}>
                {org.logoUrl
                  ? <img src={org.logoUrl} alt={org.companyName} className="w-full h-full object-contain" />
                  : <span className="text-3xl font-black" style={{ color: 'var(--color-primary)' }}>{org.companyName.charAt(0)}</span>
                }
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <h1 className="text-2xl font-bold" style={{ color: 'var(--color-foreground)' }}>{org.companyName}</h1>
                  {org.isVerified && <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">✓ Verified</span>}
                </div>
                {org.industry && <p className="text-sm mb-3" style={{ color: 'var(--color-muted-foreground)' }}>{org.industry}</p>}
                <div className="flex flex-wrap gap-4 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                  {org.headquartersLocation && <span>📍 {org.headquartersLocation}</span>}
                  {org.foundedYear && <span>🗓 Founded {org.foundedYear}</span>}
                  <span>💼 {org.activeJobsCount} open roles</span>
                </div>
              </div>
            </div>
            {org.description && (
              <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>{org.description}</p>
            )}
            {org.about && (
              <div className="mt-4 p-4 rounded-xl" style={{ background: 'var(--color-muted)' }}>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>{org.about}</p>
              </div>
            )}
            <div className="flex gap-3 mt-4">
              {org.website && <a href={org.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">Website ↗</a>}
              {org.linkedinUrl && <a href={org.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">LinkedIn ↗</a>}
            </div>
          </div>
        </motion.div>
      </div>
    </PublicLayout>
  );
}
