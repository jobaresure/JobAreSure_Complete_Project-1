import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Briefcase, Brain, Sparkles, Target, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const EcosystemGridSection: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const resumeRoute = isAuthenticated ? '/dashboard/seeker/resume' : '/login';

  const CARDS = [
    {
      icon: Briefcase,
      color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-500',
      title: '💼 Find Opportunities',
      desc: 'Discover jobs matching your skills and goals with real-time application tracking.',
      cta: 'Explore Jobs',
      to: '/jobs',
    },
    {
      icon: Brain,
      color: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-500',
      title: '🧠 Practice & Prepare',
      desc: 'Practice company-wise and skill-wise interview questions curated for top tech firms.',
      cta: 'Start Practicing',
      to: '/practice',
    },
    {
      icon: Sparkles,
      color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400',
      title: '✨ AI Resume Studio',
      desc: 'Build an ATS-ready resume and improve your content with instant AI polishing.',
      cta: 'Build Resume',
      to: resumeRoute,
    },
    {
      icon: Target,
      color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-500',
      title: '🎯 Tailor & Apply',
      desc: 'Tailor your resume specifically to the job description before submitting your application.',
      cta: 'Explore Jobs',
      to: '/jobs',
    },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20">
            Complete Platform
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            Everything you need to move forward.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--color-muted-foreground)' }}>
            A unified career toolkit giving you an unfair advantage from discovery to offer letter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {CARDS.map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              whileHover={{ y: -6 }}
              className="p-6 rounded-3xl border glass-card flex flex-col justify-between space-y-5 bg-white/70 dark:bg-slate-900/70 border-white/20 dark:border-white/10 shadow-lg hover:shadow-2xl transition-all"
            >
              <div className="space-y-3">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br border flex items-center justify-center ${card.color}`}>
                  <card.icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--color-foreground)' }}>{card.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
                  {card.desc}
                </p>
              </div>

              <Link
                to={card.to}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:gap-2.5 transition-all"
              >
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
