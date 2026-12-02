import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Briefcase, Brain, Sparkles, Target, FileText, Rocket, MapPin, CheckCircle2 } from 'lucide-react';

export const CareerEcosystem: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  const getFloatProps = (delay: number, yDistance = 12, duration = 4.5) => {
    if (shouldReduceMotion) return {};
    return {
      animate: {
        y: [-yDistance / 2, yDistance / 2, -yDistance / 2],
        rotate: [-1, 1, -1],
      },
      transition: {
        duration,
        repeat: Infinity,
        ease: 'easeInOut' as const,
        delay,
      },
    };
  };

  return (
    <div className="relative w-full h-[480px] sm:h-[520px] flex items-center justify-center select-none overflow-hidden sm:overflow-visible">
      {/* ── Background Glowing Network Lines ──────────────────── */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <defs>
          <linearGradient id="lineGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="lineGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Network connection lines */}
        <line x1="22%" y1="18%" x2="50%" y2="50%" stroke="url(#lineGrad1)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
        <line x1="80%" y1="18%" x2="50%" y2="50%" stroke="url(#lineGrad2)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
        <line x1="15%" y1="50%" x2="50%" y2="50%" stroke="url(#lineGrad1)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
        <line x1="85%" y1="50%" x2="50%" y2="50%" stroke="url(#lineGrad2)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
        <line x1="22%" y1="82%" x2="50%" y2="50%" stroke="url(#lineGrad1)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
        <line x1="78%" y1="82%" x2="50%" y2="50%" stroke="url(#lineGrad2)" strokeWidth="1.5" strokeDasharray="4 4" className="animate-line-flow" />
      </svg>

      {/* ── Central Core Node ───────────────────────────────────── */}
      <div className="relative z-10 flex items-center justify-center">
        {/* Pulsing ambient outer glow */}
        <div className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-blue-500/20 dark:bg-blue-500/30 blur-3xl animate-pulse-glow" />

        {/* Rotating ring border */}
        <div className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full border border-blue-400/30 dark:border-blue-400/20 animate-[spin_16s_linear_infinite]" />

        {/* Central Core Pill */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="relative z-20 w-32 h-32 sm:w-40 sm:h-40 rounded-full glass-float border border-white/30 dark:border-white/15 flex flex-col items-center justify-center text-center p-3 shadow-2xl backdrop-blur-xl bg-white/10 dark:bg-slate-900/70"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl gradient-primary flex items-center justify-center text-white mb-1.5 shadow-md shadow-blue-500/30">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            Your Career
          </span>
          <span className="text-[10px] text-blue-600 dark:text-blue-300 font-medium">JobAreSure Ecosystem</span>
        </motion.div>
      </div>

      {/* ── CARD 1: 💼 Find Jobs — Top Left ─────────────────── */}
      <motion.div
        {...getFloatProps(0, 10, 5)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute top-[6%] left-[2%] sm:left-[5%] z-20 w-[190px] sm:w-[220px] glass-card p-3.5 sm:p-4 rounded-2xl border border-white/20 dark:border-white/10 backdrop-blur-md shadow-xl bg-white/70 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">💼 Find Jobs</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">10k+ Active Listings</p>
          </div>
        </div>
      </motion.div>

      {/* ── CARD 2: 🧠 Practice — Top Right ─────────────── */}
      <motion.div
        {...getFloatProps(0.8, 14, 5.5)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute top-[8%] right-[2%] sm:right-[5%] z-20 w-[190px] sm:w-[220px] glass-card p-3.5 sm:p-4 rounded-2xl border border-white/20 dark:border-white/10 backdrop-blur-md shadow-xl bg-white/70 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">🧠 Practice</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Company & Tech Qs</p>
          </div>
        </div>
      </motion.div>

      {/* ── CARD 3: ✨ AI Resume — Mid Left ──────────────── */}
      <motion.div
        {...getFloatProps(1.2, 12, 4.8)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute top-[44%] left-[0%] sm:left-[2%] z-20 w-[190px] sm:w-[220px] glass-card p-3.5 sm:p-4 rounded-2xl border border-blue-500/30 dark:border-blue-500/30 backdrop-blur-md shadow-xl bg-blue-50/80 dark:bg-slate-900/80"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl gradient-primary text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-yellow-300" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-blue-600 dark:text-blue-400 truncate">✨ AI Resume</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">ATS Optimization</p>
          </div>
        </div>
      </motion.div>

      {/* ── CARD 4: 🎯 Job Matching — Mid Right ───────────── */}
      <motion.div
        {...getFloatProps(1.6, 16, 5.2)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute top-[46%] right-[0%] sm:right-[2%] z-20 w-[190px] sm:w-[220px] glass-card p-3.5 sm:p-4 rounded-2xl border border-white/20 dark:border-white/10 backdrop-blur-md shadow-xl bg-white/70 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">🎯 Job Matching</h4>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">94% Relevance Match</p>
          </div>
        </div>
      </motion.div>

      {/* ── CARD 5: 📄 ATS Resume — Bottom Left ──────────────── */}
      <motion.div
        {...getFloatProps(2.0, 10, 4.6)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute bottom-[6%] left-[4%] sm:left-[8%] z-20 w-[190px] sm:w-[210px] glass-card p-3.5 sm:p-4 rounded-2xl border border-white/20 dark:border-white/10 backdrop-blur-md shadow-xl bg-white/70 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">📄 ATS Score</h4>
            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">Score: 87/100</p>
          </div>
        </div>
      </motion.div>

      {/* ── CARD 6: 🚀 Career Growth — Bottom Right ───────────── */}
      <motion.div
        {...getFloatProps(2.4, 12, 5.0)}
        whileHover={{ scale: 1.04, y: -4 }}
        className="absolute bottom-[8%] right-[4%] sm:right-[8%] z-20 w-[190px] sm:w-[210px] glass-card p-3.5 sm:p-4 rounded-2xl border border-white/20 dark:border-white/10 backdrop-blur-md shadow-xl bg-white/70 dark:bg-slate-900/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">🚀 Career Growth</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Tailor & Apply</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
