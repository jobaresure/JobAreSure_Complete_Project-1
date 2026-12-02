import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Briefcase, CheckCircle, Users } from 'lucide-react';
import { OrganizationListResponse } from '../types';

interface CompanyCardProps {
  org: OrganizationListResponse;
  index?: number;
}

export function CompanyCard({ org, index = 0 }: CompanyCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Link
        to={`/organizations/${org.id}`}
        className="card card-hover block p-5 group"
      >
        <div className="flex items-start gap-4">
          {/* Logo */}
          <div className="w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden shadow-sm transition-transform duration-300 group-hover:scale-110" style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}>
            {org.logoUrl ? (
              <img src={org.logoUrl} alt={org.companyName} className="w-full h-full object-contain" />
            ) : (
              <span className="font-bold text-xl" style={{ color: 'var(--color-primary)' }}>
                {org.companyName.charAt(0)}
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate" style={{ color: 'var(--color-foreground)' }}>
                {org.companyName}
              </h3>
              {org.isVerified && (
                <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />
              )}
            </div>

            {org.industry && (
              <p className="text-xs mb-2" style={{ color: 'var(--color-muted-foreground)' }}>{org.industry}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
              {org.headquartersLocation && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {org.headquartersLocation}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> {org.activeJobsCount} open roles
              </span>
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" /> {org.employersCount} recruiters
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
