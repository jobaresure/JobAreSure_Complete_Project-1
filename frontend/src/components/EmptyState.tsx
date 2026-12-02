import React from 'react';
import { motion } from 'framer-motion';
import { Search, Inbox, FileText, Building2, AlertCircle } from 'lucide-react';

type EmptyType = 'jobs' | 'applications' | 'companies' | 'search' | 'generic';

const CONFIG: Record<EmptyType, { icon: React.ReactNode; title: string; description: string }> = {
  jobs: {
    icon: <Briefcase />,
    title: 'No jobs found',
    description: 'Try adjusting your filters or search terms.',
  },
  applications: {
    icon: <FileText />,
    title: 'No applications yet',
    description: "You haven't applied to any jobs yet. Start exploring!",
  },
  companies: {
    icon: <Building2 />,
    title: 'No companies found',
    description: 'No companies match your search criteria.',
  },
  search: {
    icon: <Search />,
    title: 'No results',
    description: 'Try different keywords or remove some filters.',
  },
  generic: {
    icon: <Inbox />,
    title: 'Nothing here yet',
    description: 'There is nothing to display at the moment.',
  },
};

function Briefcase() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

interface EmptyStateProps {
  type?: EmptyType;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ type = 'generic', title, description, action }: EmptyStateProps) {
  const config = CONFIG[type];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}
      >
        {config.icon}
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-foreground)' }}>
        {title ?? config.title}
      </h3>
      <p className="text-sm max-w-xs" style={{ color: 'var(--color-muted-foreground)' }}>
        {description ?? config.description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}
