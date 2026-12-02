import React from 'react';
import { cn } from '../utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  gradient?: string;
  className?: string;
}

export function StatCard({ title, value, icon, change, changeType = 'neutral', gradient, className }: StatCardProps) {
  const changeColors = {
    positive: 'text-green-600 dark:text-green-400',
    negative: 'text-red-500 dark:text-red-400',
    neutral: 'text-gray-500 dark:text-gray-400',
  };

  return (
    <div
      className={cn(
        'card card-hover p-5 flex items-start gap-4 group',
        className
      )}
    >
      <div
        className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110',
          gradient ?? 'gradient-primary'
        )}
      >
        <div className="text-white [&_svg]:w-5 [&_svg]:h-5">{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium mb-0.5 truncate" style={{ color: 'var(--color-muted-foreground)' }}>
          {title}
        </p>
        <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--color-foreground)' }}>
          {value}
        </p>
        {change && (
          <p className={cn('text-xs mt-1', changeColors[changeType])}>
            {change}
          </p>
        )}
      </div>
    </div>
  );
}
