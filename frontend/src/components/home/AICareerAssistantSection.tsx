import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Bot, ArrowRight, Zap, CheckCircle2, ChevronRight, MessageSquare } from 'lucide-react';

const SKILLS_STRENGTH = [
  { name: 'Python', percentage: 92, color: 'bg-emerald-500' },
  { name: 'SQL & Database', percentage: 81, color: 'bg-blue-500' },
  { name: 'React & Frontend', percentage: 74, color: 'bg-indigo-500' },
  { name: 'Data Structures & Algorithms', percentage: 63, color: 'bg-amber-500' },
];

export const AICareerAssistantSection: React.FC = () => {
  return (
    <section className="ai-section py-20 px-4 relative z-10 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* ── Left Column: Description ─────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold text-purple-600 dark:text-purple-300 bg-purple-500/10 border border-purple-500/20 mb-4">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              AI Intelligence Layer
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4" style={{ color: 'var(--color-foreground)' }}>
              Meet your AI career companion.
            </h2>

            <p className="text-base sm:text-lg leading-relaxed mb-6" style={{ color: 'var(--color-muted-foreground)' }}>
              JobAreSure uses smart analytics to identify your skill gaps, match you with top hiring roles, and build personalized practice regimens to accelerate your career growth.
            </p>

            <ul className="space-y-3 mb-8">
              {[
                'Automated skill strength analysis & practice suggestions',
                'Real-time interview feedback based on company patterns',
                'Customized job match scoring tailored to your experience',
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-2.5 text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                  <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3">
              <div className="px-4 py-2 rounded-xl glass-card text-xs font-medium border border-white/10 flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Instant Feedback Engine</span>
              </div>
              <div className="px-4 py-2 rounded-xl glass-card text-xs font-medium border border-white/10 flex items-center gap-2">
                <Bot className="w-3.5 h-3.5 text-blue-500" />
                <span>Smart Prep Insights</span>
              </div>
            </div>
          </motion.div>

          {/* ── Right Column: AI Visual Card Panel ────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            {/* Ambient Background Glow */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-purple-500/20 via-blue-500/20 to-emerald-500/20 blur-2xl opacity-70 pointer-events-none" />

            <div className="relative glass-card p-6 sm:p-7 rounded-3xl border border-white/20 dark:border-white/10 backdrop-blur-xl shadow-2xl bg-white/80 dark:bg-slate-900/80">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-200/50 dark:border-slate-800 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">✦ Career AI</h3>
                    <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      Active Companion
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20">
                  Profile Rating: 88%
                </span>
              </div>

              {/* Profile Strengths */}
              <div className="mb-6">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-3 tracking-wide uppercase">
                  Skill Strength Breakdown
                </p>
                <div className="space-y-3.5">
                  {SKILLS_STRENGTH.map(({ name, percentage, color }) => (
                    <div key={name}>
                      <div className="flex justify-between text-xs font-semibold mb-1 text-slate-800 dark:text-slate-200">
                        <span>{name}</span>
                        <span>{percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${percentage}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                          className={`h-full rounded-full ${color}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Action Card */}
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block">
                    Recommended Next Action
                  </span>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    → Practice 5 DSA questions to boost interview readiness
                  </p>
                </div>
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>

              {/* Sample AI Prompts */}
              <div className="flex flex-wrap gap-2">
                <button className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5">
                  <MessageSquare className="w-3 h-3 text-purple-500" />
                  Analyze My Resume
                </button>
                <button className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-300 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5">
                  <Bot className="w-3 h-3 text-blue-500" />
                  TCS Mock Strategy
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
