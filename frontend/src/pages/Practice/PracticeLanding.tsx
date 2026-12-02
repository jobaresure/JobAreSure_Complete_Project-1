import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Code2, ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { COMPANY_CONFIGS, LANGUAGE_CONFIGS } from '../../data/practice';

const groupedLanguages = LANGUAGE_CONFIGS.reduce<Record<string, typeof LANGUAGE_CONFIGS>>((acc, lang) => {
  if (!acc[lang.group]) acc[lang.group] = [];
  acc[lang.group].push(lang);
  return acc;
}, {});

export function PracticeLanding() {
  return (
    <PublicLayout>
      <div className="min-h-screen">
        {/* ── Hero ────────────────────────────────────────────── */}
        <section className="gradient-hero py-20 sm:py-28 px-4 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-20 -right-20 w-[400px] h-[400px] bg-indigo-500/8 rounded-full blur-[100px]" />
            <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-600/8 rounded-full blur-[100px]" />
          </div>
          <div className="max-w-4xl mx-auto text-center relative z-10">
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, ease: 'backOut' }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-indigo-400/25 text-indigo-300 bg-indigo-500/10 mb-6"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Interview Preparation
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl font-extrabold text-white leading-tight mb-5"
            >
              Practice &{' '}
              <span className="text-gradient-hero">Prepare</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-blue-200/70 text-lg max-w-lg mx-auto"
            >
              Build the skills. Master the questions. Get interview-ready.
            </motion.p>
          </div>
        </section>

        {/* ── Company Based ──────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-2.5 mb-2">
              <Building2 className="w-5 h-5 text-blue-500" />
              <h2 className="text-2xl font-bold" style={{ color: 'var(--color-foreground)' }}>Company Based</h2>
            </div>
            <p className="text-sm mb-8" style={{ color: 'var(--color-muted-foreground)' }}>
              Practice interview questions from top companies.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {COMPANY_CONFIGS.map((company, i) => (
                <motion.div
                  key={company.slug}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.04 }}
                >
                  <Link
                    to={`/practice/company/${company.slug}`}
                    className="card-premium p-5 flex items-start gap-4 group cursor-pointer block h-full"
                  >
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg font-bold shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-110"
                      style={{ background: company.color }}
                    >
                      {company.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" style={{ color: 'var(--color-foreground)' }}>
                        {company.name}
                      </h3>
                      <p className="text-xs line-clamp-2" style={{ color: 'var(--color-muted-foreground)' }}>
                        {company.categories.join(' · ')}
                      </p>
                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        Practice <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Languages & Tools ──────────────────────────────── */}
        <section className="py-16 px-4" style={{ background: 'var(--color-muted)' }}>
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-2.5 mb-2">
              <Code2 className="w-5 h-5 text-indigo-500" />
              <h2 className="text-2xl font-bold" style={{ color: 'var(--color-foreground)' }}>Languages & Tools</h2>
            </div>
            <p className="text-sm mb-8" style={{ color: 'var(--color-muted-foreground)' }}>
              Strengthen your programming and technical skills.
            </p>

            {Object.entries(groupedLanguages).map(([group, langs]) => (
              <div key={group} className="mb-10 last:mb-0">
                <h3 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--color-muted-foreground)' }}>
                  {group}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {langs.map((lang, i) => (
                    <motion.div
                      key={lang.slug}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: i * 0.03 }}
                    >
                      <Link
                        to={`/practice/language/${lang.slug}`}
                        className="card-premium p-4 flex items-center gap-3.5 group cursor-pointer block"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0 transition-transform duration-300 group-hover:scale-110"
                          style={{ background: lang.color }}
                        >
                          {lang.name.substring(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" style={{ color: 'var(--color-foreground)' }}>
                            {lang.name}
                          </h4>
                          <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>
                            {lang.categories.length} topics
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" style={{ color: 'var(--color-muted-foreground)' }} />
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
