import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ShieldCheck, Target, FileDown, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AIResumeSection: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const resumeRoute = isAuthenticated ? '/dashboard/seeker/resume' : '/login';

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 relative z-10 overflow-hidden bg-slate-900/40 dark:bg-slate-950/60 border-y border-slate-800/50">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* ── Left Column: Description & CTAs ─────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
              Integrated AI Resume Studio
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Your Resume, <br />
              <span className="text-gradient">Powered by AI.</span>
            </h2>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Create, improve, analyze, and tailor your resume for the jobs you actually want. Stand out to recruiters with ATS-optimized formatting and AI-polished phrasing.
            </p>

            <ul className="space-y-3 max-w-md mx-auto lg:mx-0 text-left">
              {[
                'Instant ATS score & missing keyword analysis',
                'AI Polish for summary, work bullets, and project descriptions',
                'Job description matching & 1-click tailored resume applications',
                'Multi-template PDF export matching clean A4 preview'
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link
                to={resumeRoute}
                className="px-8 py-4 rounded-2xl font-extrabold text-sm text-white gradient-primary shadow-xl shadow-blue-500/25 hover:scale-[1.02] transition-transform flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-yellow-300" /> Create My Resume
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* ── Right Column: Interactive Miniature A4 Resume Card Visual ───── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative flex justify-center"
          >
            {/* Ambient Background Glow */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-blue-600/30 via-purple-600/30 to-emerald-600/30 blur-3xl opacity-70 pointer-events-none" />

            {/* Container */}
            <div className="relative w-full max-w-[420px] aspect-[1/1.3] bg-white rounded-2xl shadow-2xl p-6 text-slate-800 flex flex-col justify-between select-none border border-slate-200 transform transition-all duration-300 hover:rotate-1">
              <div>
                {/* Header */}
                <div className="border-b border-slate-200 pb-3 mb-3">
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight uppercase">JOHN DOE</h3>
                  <p className="text-xs font-semibold text-blue-600 uppercase">AI / ML Engineer</p>
                  <p className="text-[10px] text-slate-500 mt-1">john.doe@example.com • +1 (555) 019-2834 • San Francisco, CA</p>
                </div>

                {/* Summary */}
                <div className="mb-3">
                  <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-1">Professional Summary</p>
                  <p className="text-[10px] text-slate-600 leading-tight">
                    Results-driven AI/ML Engineer with 4+ years of experience building scalable deep learning models, REST APIs, and automated cloud pipelines.
                  </p>
                </div>

                {/* Experience */}
                <div className="mb-3">
                  <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-1">Work Experience</p>
                  <div className="space-y-1.5">
                    <div>
                      <p className="text-[10px] font-bold text-slate-900">Senior ML Engineer — TechCorp (2022 - Present)</p>
                      <p className="text-[9px] text-slate-600 pl-2">• Architected real-time prediction service reducing latency by 42%.</p>
                      <p className="text-[9px] text-slate-600 pl-2">• Deployed PyTorch models handling 50k+ daily queries.</p>
                    </div>
                  </div>
                </div>

                {/* Skills */}
                <div>
                  <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-1">Skills</p>
                  <div className="flex flex-wrap gap-1">
                    {['Python', 'PyTorch', 'SQL', 'FastAPI', 'Docker', 'AWS'].map((s) => (
                      <span key={s} className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Watermark */}
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-400">
                <span>JobAreSure ATS Ready</span>
                <span>Template: Modern ATS</span>
              </div>
            </div>

            {/* ── Floating Tool Badge 1: ATS Audit (Top Right) ── */}
            <motion.div
              animate={{ y: [-6, 6, -6] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-4 -right-4 sm:right-2 z-20 glass-card px-4 py-3 rounded-2xl border border-emerald-500/30 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">✓ ATS Audit</span>
                <span className="text-sm font-extrabold text-white">Score: 87 / 100</span>
              </div>
            </motion.div>

            {/* ── Floating Tool Badge 2: AI Polish (Bottom Left) ── */}
            <motion.div
              animate={{ y: [6, -6, 6] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="absolute -bottom-4 -left-4 sm:left-2 z-20 glass-card px-4 py-3 rounded-2xl border border-blue-500/30 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl gradient-primary text-white flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5 text-yellow-300" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">✨ AI Polish</span>
                <span className="text-xs font-semibold text-slate-200">Action Verbs & Impact</span>
              </div>
            </motion.div>

            {/* ── Floating Tool Badge 3: Job Tailoring (Bottom Right) ── */}
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute bottom-12 -right-4 sm:-right-6 z-20 glass-card px-3.5 py-2.5 rounded-2xl border border-purple-500/30 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl flex items-center gap-2.5"
            >
              <Target className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-purple-300">🎯 94% Job Match</span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
