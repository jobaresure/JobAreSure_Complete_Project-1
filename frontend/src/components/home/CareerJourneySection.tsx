import React from 'react';
import { motion } from 'framer-motion';
import { Search, BookOpen, Send, TrendingUp, Compass } from 'lucide-react';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Discover',
    desc: 'Find curated job opportunities matching your skills, location, and career goals.',
    icon: Search,
    color: 'from-blue-500 to-indigo-500',
  },
  {
    step: '02',
    title: 'Prepare',
    desc: 'Practice real company interview questions and hone language & CS fundamentals.',
    icon: BookOpen,
    color: 'from-indigo-500 to-purple-500',
  },
  {
    step: '03',
    title: 'Apply',
    desc: 'Apply directly to verified employers with customized resume profiles.',
    icon: Send,
    color: 'from-purple-500 to-pink-500',
  },
  {
    step: '04',
    title: 'Grow',
    desc: 'Track applications, analyze interview feedback, and elevate your salary potential.',
    icon: TrendingUp,
    color: 'from-emerald-500 to-teal-500',
  },
];

export const CareerJourneySection: React.FC = () => {
  return (
    <section className="journey-section py-20 px-4 relative z-10" style={{ background: 'var(--color-muted)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 mb-3">
            <Compass className="w-3.5 h-3.5" />
            Structured Growth Pathway
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            Your Career Journey
          </h2>
          <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>
            Four simple steps designed to take you from candidate to confident professional.
          </p>
        </div>

        {/* ── Desktop Horizontal / Mobile Vertical Timeline ─────────── */}
        <div className="relative">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-12 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500 opacity-30 z-0" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {JOURNEY_STEPS.map(({ step, title, desc, icon: Icon, color }, idx) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                className="glass-card p-6 rounded-2xl border border-white/10 dark:border-white/5 relative flex flex-col items-start transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
              >
                {/* Step badge */}
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center font-extrabold text-lg shadow-md mb-5`}>
                  <Icon className="w-6 h-6" />
                </div>

                <span className="text-xs font-bold tracking-wider text-blue-600 dark:text-blue-400 mb-1">
                  STEP {step}
                </span>

                <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--color-foreground)' }}>
                  {title}
                </h3>

                <p className="text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
                  {desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
