import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, FileText, Sparkles, Send, ArrowRight, Check } from 'lucide-react';

export const JobResumeWorkflowSection: React.FC = () => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 relative z-10 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
            End-to-End Workflow
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            One connected workflow. Maximum callback rate.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--color-muted-foreground)' }}>
            JobAreSure bridges the gap between job discovery and candidate application.
          </p>
        </div>

        {/* Workflow Diagram Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          {/* Node 1: Target Job */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="p-5 rounded-2xl border border-blue-500/30 bg-blue-50/50 dark:bg-slate-900/80 shadow-lg space-y-2 text-center md:text-left"
          >
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Briefcase className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase tracking-wider">01. Target Job</span>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Software Engineer</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Google • Bengaluru</p>
          </motion.div>

          {/* Node 2: Base Resume */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="p-5 rounded-2xl border border-purple-500/30 bg-purple-50/50 dark:bg-slate-900/80 shadow-lg space-y-2 text-center md:text-left"
          >
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
              <FileText className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase tracking-wider">02. Base Resume</span>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">John_Doe_CV.pdf</p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">ATS Score: 87%</p>
          </motion.div>

          {/* Node 3: AI Tailoring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="p-5 rounded-2xl border border-yellow-500/30 bg-yellow-50/50 dark:bg-slate-900/80 shadow-lg space-y-2 text-center md:text-left"
          >
            <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase tracking-wider">03. AI Tailoring</span>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">+ 4 Target Keywords</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Matched 94% skills</p>
          </motion.div>

          {/* Node 4: Apply */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.45 }}
            className="p-5 rounded-2xl gradient-primary text-white shadow-xl space-y-2 text-center md:text-left"
          >
            <div className="flex items-center gap-2 text-white/90">
              <Send className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase tracking-wider">04. Submitted</span>
            </div>
            <p className="text-sm font-bold text-white">Application Sent</p>
            <p className="text-xs text-blue-100 flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-300" /> High Candidate Rank
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
