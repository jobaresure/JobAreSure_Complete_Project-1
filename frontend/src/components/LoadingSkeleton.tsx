import React from 'react';
import { cn } from '../utils';

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-lg', className)} />;
}

export function JobCardSkeleton() {
  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-start gap-3">
        <LoadingSkeleton className="w-11 h-11 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <LoadingSkeleton className="h-4 w-3/4" />
          <LoadingSkeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="flex gap-2">
        <LoadingSkeleton className="h-6 w-20 rounded-full" />
        <LoadingSkeleton className="h-6 w-16 rounded-full" />
      </div>
      <LoadingSkeleton className="h-3 w-1/3" />
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="card p-5 flex items-start gap-4">
      <LoadingSkeleton className="w-12 h-12 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2">
        <LoadingSkeleton className="h-3 w-20" />
        <LoadingSkeleton className="h-7 w-16" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      <LoadingSkeleton className="h-10 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <LoadingSkeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="card p-6 flex items-start gap-5">
        <LoadingSkeleton className="w-20 h-20 rounded-full shrink-0" />
        <div className="flex-1 space-y-3">
          <LoadingSkeleton className="h-5 w-48" />
          <LoadingSkeleton className="h-4 w-64" />
          <LoadingSkeleton className="h-3 w-32" />
        </div>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="card p-6 space-y-3">
          <LoadingSkeleton className="h-4 w-32" />
          <LoadingSkeleton className="h-3 w-full" />
          <LoadingSkeleton className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}
