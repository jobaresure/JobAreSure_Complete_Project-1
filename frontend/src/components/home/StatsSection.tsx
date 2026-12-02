import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Building2, BookOpen, TrendingUp } from 'lucide-react';

/* ── Count up hook ───────────────────────────────────────────── */
function useCountUp(end: number, duration = 2000) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const animate = (now: number) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return { count, ref };
}

const STATS_DATA = [
  { icon: Briefcase, label: 'Job Opportunities', value: 10, suffix: 'K+' },
  { icon: Building2, label: 'Hiring Companies', value: 500, suffix: '+' },
  { icon: BookOpen, label: 'Practice Questions', value: 50, suffix: 'K+' },
  { icon: TrendingUp, label: 'Career Satisfaction', value: 95, suffix: '%' },
];

export const StatsSection: React.FC = () => {
  return (
    <section className="stats-section py-12 px-4 relative z-10 border-y" style={{ borderColor: 'var(--color-border)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {STATS_DATA.map(({ icon: Icon, label, value, suffix }, idx) => {
            const { count, ref } = useCountUp(value);
            return (
              <motion.div
                key={label}
                ref={ref}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="stat-card glass-card p-5 sm:p-6 rounded-2xl text-center border border-white/10 dark:border-white/5 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
              >
                <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-3 shadow-md shadow-blue-500/20">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight" style={{ color: 'var(--color-foreground)' }}>
                  {count}{suffix}
                </div>
                <div className="text-xs sm:text-sm font-medium mt-1" style={{ color: 'var(--color-muted-foreground)' }}>
                  {label}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
