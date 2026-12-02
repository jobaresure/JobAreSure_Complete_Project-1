import React from 'react';
import { motion } from 'framer-motion';
import { FilePlus, Sparkles, ShieldCheck, Target } from 'lucide-react';

export const HowResumeAIWorksSection: React.FC = () => {
  const STEPS = [
    {
      step: '01',
      icon: FilePlus,
      title: 'Build',
      desc: 'Create your resume from scratch or import an existing PDF/DOCX file.',
      color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
    },
    {
      step: '02',
      icon: Sparkles,
      title: 'Improve',
      desc: 'Use AI Polish to strengthen action verbs, bullet points, and summary content.',
      color: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
    },
    {
      step: '03',
      icon: ShieldCheck,
      title: 'Analyze',
      desc: 'Run an ATS audit to calculate your compatibility score and identify missing keywords.',
      color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      step: '04',
      icon: Target,
      title: 'Tailor',
      desc: 'Customize your resume specifically for the target job description before applying.',
      color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 relative z-10 overflow-hidden bg-slate-900/30 dark:bg-slate-950/40">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20">
            How Resume AI Works
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            From Resume to Application.
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Four simple steps to engineer an application recruiters cannot ignore.
          </p>
        </div>

        {/* 4-Step Timeline connected grid */}
        <div className="relative">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-12 right-12 h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-amber-500 -translate-y-1/2 opacity-30 pointer-events-none" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {STEPS.map((s, idx) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.12 }}
                className="p-6 rounded-3xl border border-white/10 glass-card bg-slate-900/80 backdrop-blur-xl flex flex-col space-y-4 relative"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-bold ${s.color}`}>
                    <s.icon className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-black text-slate-700 dark:text-slate-700 tracking-tighter">
                    {s.step}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Step {s.step} — {s.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
