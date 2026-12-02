import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Code2, ArrowRight, Sparkles, CheckCircle } from 'lucide-react';

const COMPANY_CHIPS = ['TCS', 'Infosys', 'Accenture', 'Amazon', 'Microsoft', 'Google'];
const SKILL_CHIPS = ['Python', 'Java', 'C++', 'JavaScript', 'SQL', 'React', 'DSA', 'System Design'];

export const PracticeSection: React.FC = () => {
  return (
    <section className="practice-section py-20 px-4 relative z-10">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Interview Preparation Engine
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            Practice smarter. Interview with confidence.
          </h2>
          <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>
            Master real company interview questions and sharpen core programming skills with curated solution explanations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* ── CARD 1: Company Based ─────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              to="/practice"
              className="group glass-card p-8 rounded-3xl border border-white/20 dark:border-white/10 relative overflow-hidden block transition-all duration-300 hover:shadow-2xl hover:border-blue-500/40 bg-gradient-to-br from-blue-500/5 via-transparent to-indigo-500/5"
            >
              {/* Background ambient glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-500 pointer-events-none" />

              <div className="w-14 h-14 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6 shadow-md transition-transform duration-300 group-hover:scale-110">
                <Building2 className="w-7 h-7" />
              </div>

              <h3 className="text-2xl font-bold mb-3" style={{ color: 'var(--color-foreground)' }}>
                Company Based
              </h3>

              <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--color-muted-foreground)' }}>
                Target company-specific hiring rounds. Practice Aptitude, Technical, and HR questions asked at top organizations.
              </p>

              {/* Company chips */}
              <div className="flex flex-wrap gap-2 mb-8">
                {COMPANY_CHIPS.map((name) => (
                  <span
                    key={name}
                    className="px-3 py-1 rounded-xl text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20"
                  >
                    {name}
                  </span>
                ))}
              </div>

              <div className="inline-flex items-center gap-2 font-bold text-sm text-blue-600 dark:text-blue-400 group-hover:gap-3 transition-all">
                Practice by company <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </motion.div>

          {/* ── CARD 2: Languages & Tools ─────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              to="/practice"
              className="group glass-card p-8 rounded-3xl border border-white/20 dark:border-white/10 relative overflow-hidden block transition-all duration-300 hover:shadow-2xl hover:border-purple-500/40 bg-gradient-to-br from-purple-500/5 via-transparent to-indigo-500/5"
            >
              {/* Background ambient glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-purple-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-500 pointer-events-none" />

              <div className="w-14 h-14 rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-6 shadow-md transition-transform duration-300 group-hover:scale-110">
                <Code2 className="w-7 h-7" />
              </div>

              <h3 className="text-2xl font-bold mb-3" style={{ color: 'var(--color-foreground)' }}>
                Languages & Tools
              </h3>

              <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--color-muted-foreground)' }}>
                Strengthen core computer science fundamentals, coding syntax, algorithms, system design, and frameworks.
              </p>

              {/* Skill chips */}
              <div className="flex flex-wrap gap-2 mb-8">
                {SKILL_CHIPS.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-xl text-xs font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <div className="inline-flex items-center gap-2 font-bold text-sm text-purple-600 dark:text-purple-400 group-hover:gap-3 transition-all">
                Explore skills <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
