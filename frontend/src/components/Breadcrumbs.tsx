import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center gap-1.5 text-sm mb-6" aria-label="Breadcrumb">
      <Link to="/" className="transition-colors hover:text-blue-600 flex items-center" style={{ color: 'var(--color-muted-foreground)' }}>
        <Home className="w-4 h-4" />
      </Link>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          <ChevronRight className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
          {item.to && i < items.length - 1 ? (
            <Link to={item.to} className="transition-colors hover:text-blue-600" style={{ color: 'var(--color-muted-foreground)' }}>
              {item.label}
            </Link>
          ) : (
            <span className="font-medium" style={{ color: 'var(--color-foreground)' }}>{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
