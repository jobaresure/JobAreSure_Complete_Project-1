import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Target, ArrowUpRight, BookOpen, Briefcase } from 'lucide-react';

const DREAM_COMPANIES = [
  { name: 'Google', slug: 'google', roles: '120+ roles', questions: '15 questions', color: '#4285f4' },
  { name: 'Microsoft', slug: 'microsoft', roles: '95+ roles', questions: '15 questions', color: '#00a4ef' },
  { name: 'Amazon', slug: 'amazon', roles: '150+ roles', questions: '15 questions', color: '#ff9900' },
  { name: 'TCS', slug: 'tcs', roles: '300+ roles', questions: '15 questions', color: '#1a73e8' },
  { name: 'Infosys', slug: 'infosys', roles: '210+ roles', questions: '15 questions', color: '#007cc3' },
  { name: 'Accenture', slug: 'accenture', roles: '180+ roles', questions: '15 questions', color: '#a100ff' },
  { name: 'Deloitte', slug: 'deloitte', roles: '85+ roles', questions: '12 questions', color: '#86bc25' },
  { name: 'Cognizant', slug: 'cognizant', roles: '140+ roles', questions: '12 questions', color: '#0033a0' },
];

export const DreamCompanySection: React.FC = () => {
  return (
    <section className="dream-section py-20 px-4 relative z-10" style={{ background: 'var(--color-muted)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 mb-3">
            <Target className="w-3.5 h-3.5" />
            Target Hiring Leaders
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            Prepare for your dream company
          </h2>
          <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>
            Top tech organizations actively hiring. Explore company interview packs and practice top questions.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {DREAM_COMPANIES.map((company, idx) => (
            <motion.div
              key={company.slug}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
            >
              <Link
                to={`/practice/company/${company.slug}`}
                className="group glass-card p-5 rounded-2xl border border-white/10 dark:border-white/5 flex flex-col items-center text-center transition-all duration-300 hover:scale-[1.03] hover:shadow-2xl relative overflow-hidden block"
              >
                {/* Glow accent */}
                <div
                  className="absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-30 transition-opacity duration-300 pointer-events-none"
                  style={{ background: company.color }}
                />

                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg mb-3 transition-transform duration-300 group-hover:scale-110"
                  style={{ background: company.color }}
                >
                  {company.name.charAt(0)}
                </div>

                <h3 className="text-base font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>
                  {company.name}
                </h3>

                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-3 h-3 text-blue-500" /> {company.roles}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-emerald-500" /> {company.questions}
                  </span>
                </div>

                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 group-hover:gap-1.5 transition-all">
                  Explore <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
