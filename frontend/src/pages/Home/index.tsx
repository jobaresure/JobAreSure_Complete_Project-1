import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MapPin, ArrowRight, Sparkles, Briefcase, FileCode2 } from 'lucide-react';

import { PublicLayout } from '../../layouts/PublicLayout';
import { useAuth } from '../../context/AuthContext';

import { CareerEcosystem } from '../../components/home/CareerEcosystem';
import { AIResumeSection } from '../../components/home/AIResumeSection';
import { EcosystemGridSection } from '../../components/home/EcosystemGridSection';
import { HowResumeAIWorksSection } from '../../components/home/HowResumeAIWorksSection';
import { JobResumeWorkflowSection } from '../../components/home/JobResumeWorkflowSection';

import { StatsSection } from '../../components/home/StatsSection';
import { TrendingJobsSection } from '../../components/home/TrendingJobsSection';
import { DreamCompanySection } from '../../components/home/DreamCompanySection';
import { PracticeSection } from '../../components/home/PracticeSection';
import { CareerJourneySection } from '../../components/home/CareerJourneySection';
import { AICareerAssistantSection } from '../../components/home/AICareerAssistantSection';

const QUICK_CHIPS = ['Software Engineer', 'Frontend Developer', 'Data Analyst', 'AI/ML Engineer'];

export function Home() {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useAuth();

  const resumeRoute = isAuthenticated ? '/dashboard/seeker/resume' : '/login';

  /* ── Ambient Mouse Follow Lighting (Desktop) ─────────────────── */
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  /* ── Search Handler ─────────────────────────────────────────── */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    if (location) params.set('location', location);
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <PublicLayout>
      <div className="relative overflow-x-hidden bg-radial-glow">
        {/* ════════════════════════════════════════════════════════
            1. HERO SECTION — Platform Evolution
            ════════════════════════════════════════════════════════ */}
        <section ref={heroRef} className="relative pt-32 sm:pt-40 pb-20 sm:pb-28 px-4 sm:px-6 lg:px-8 overflow-hidden gradient-hero">
          {/* Decorative ambient backdrop shapes */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-[#C4B2A5]/15 via-[#6C4938]/5 to-transparent blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto relative z-10">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              
              {/* ── Left Column: Editorial Headline & Actions (7 cols) ──── */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 space-y-6 text-center lg:text-left"
              >
                {/* Verified Platform Pill */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold badge-forest shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#35452F]" />
                  Verified Job & AI Recruitment Marketplace
                </motion.div>

                {/* Headline */}
                <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-extrabold leading-[1.08] tracking-tight text-[#12120B] dark:text-[#F3F3F2]">
                  Your next opportunity <br className="hidden sm:inline" />
                  <span className="text-[#6C4938] dark:text-[#C4B2A5] italic font-serif">starts here.</span>
                </h1>

                {/* Supporting Copy */}
                <p className="text-base sm:text-lg leading-relaxed max-w-xl mx-auto lg:mx-0 text-[#615F5E] dark:text-[#A39F97]">
                  Discover opportunities, build a stronger resume, and connect with employers through one simple platform.
                </p>

                {/* Main Action CTAs */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                  <Link
                    to="/jobs"
                    className="btn-primary py-3.5 px-6 rounded-2xl text-sm font-semibold flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" /> Find Jobs
                  </Link>

                  <Link
                    to={resumeRoute}
                    className="btn-earth py-3.5 px-6 rounded-2xl text-sm font-semibold flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#F3F3F2]" /> Create Your Resume
                  </Link>

                  <Link
                    to="/register/company"
                    className="btn-secondary py-3.5 px-6 rounded-2xl text-sm font-semibold flex items-center gap-2"
                  >
                    <Briefcase className="w-4 h-4 text-[#615F5E]" /> Hire Talent
                  </Link>
                </div>

                {/* Modular Search Bar Input */}
                <motion.form
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.25 }}
                  onSubmit={handleSearch}
                  className="p-2 rounded-3xl border bg-white/90 dark:bg-[#1C1C14]/90 shadow-xl backdrop-blur-md flex flex-col sm:flex-row gap-2 mt-6"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="flex-1 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F8F7F4] dark:bg-[#27271E] border border-transparent focus-within:border-[#6C4938]">
                    <Search className="w-4 h-4 text-[#6C4938] shrink-0" />
                    <input
                      id="hero-search-keyword"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="Role, skill, or keyword..."
                      className="flex-1 bg-transparent text-sm text-[#12120B] dark:text-[#F3F3F2] placeholder-[#615F5E] outline-none font-medium"
                    />
                  </div>

                  <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F8F7F4] dark:bg-[#27271E] border border-transparent sm:w-48 focus-within:border-[#6C4938]">
                    <MapPin className="w-4 h-4 text-[#6C4938] shrink-0" />
                    <input
                      id="hero-search-location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Location"
                      className="flex-1 bg-transparent text-sm text-[#12120B] dark:text-[#F3F3F2] placeholder-[#615F5E] outline-none font-medium"
                    />
                  </div>

                  <button
                    type="submit"
                    id="hero-search-submit"
                    className="btn-primary py-3 px-6 rounded-2xl text-sm font-semibold shrink-0 cursor-pointer"
                  >
                    Search Jobs
                  </button>
                </motion.form>

                {/* Popular Keywords Chips */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1 text-xs">
                  <span className="font-semibold text-[#615F5E]">Popular:</span>
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setKeyword(chip);
                        navigate(`/jobs?keyword=${encodeURIComponent(chip)}`);
                      }}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#27271E] text-[#12120B] dark:text-[#F3F3F2] border hover:border-[#6C4938] transition-all cursor-pointer"
                      style={{ borderColor: 'var(--color-border)' }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* ── Right Column: Career Ecosystem Visualization (5 cols) ──── */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 relative"
              >
                <CareerEcosystem />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════
            2. NEW AI RESUME FEATURE CARD SECTION
            ════════════════════════════════════════════════════════ */}
        <AIResumeSection />

        {/* ════════════════════════════════════════════════════════
            3. CAREER ECOSYSTEM GRID ("Everything you need to move forward.")
            ════════════════════════════════════════════════════════ */}
        <EcosystemGridSection />

        {/* ════════════════════════════════════════════════════════
            4. HOW RESUME AI WORKS ("From Resume to Application.")
            ════════════════════════════════════════════════════════ */}
        <HowResumeAIWorksSection />

        {/* ════════════════════════════════════════════════════════
            5. JOB + RESUME WORKFLOW CONNECTION
            ════════════════════════════════════════════════════════ */}
        <JobResumeWorkflowSection />

        {/* ════════════════════════════════════════════════════════
            6. STATS SECTION
            ════════════════════════════════════════════════════════ */}
        <StatsSection />

        {/* ════════════════════════════════════════════════════════
            7. TRENDING JOBS SECTION
            ════════════════════════════════════════════════════════ */}
        <TrendingJobsSection />

        {/* ════════════════════════════════════════════════════════
            8. DREAM COMPANY SECTION
            ════════════════════════════════════════════════════════ */}
        <DreamCompanySection />

        {/* ════════════════════════════════════════════════════════
            9. PRACTICE & PREPARE SECTION
            ════════════════════════════════════════════════════════ */}
        <PracticeSection />

        {/* ════════════════════════════════════════════════════════
            10. CAREER JOURNEY SECTION
            ════════════════════════════════════════════════════════ */}
        <CareerJourneySection />

        {/* ════════════════════════════════════════════════════════
            11. AI CAREER ASSISTANT SECTION
            ════════════════════════════════════════════════════════ */}
        <AICareerAssistantSection />

        {/* ════════════════════════════════════════════════════════
            12. FINAL CTA SECTION
            ════════════════════════════════════════════════════════ */}
        <section className="cta-section py-20 px-4 relative z-10">
          <div className="max-w-4xl mx-auto">
            <div className="glass-card p-10 sm:p-14 rounded-3xl gradient-primary shadow-2xl relative overflow-hidden text-center text-white border border-white/20">
              <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

              <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 relative z-10">
                Your next opportunity starts here.
              </h2>
              <p className="text-blue-100/90 text-base sm:text-lg max-w-xl mx-auto mb-8 relative z-10">
                Discover jobs, practice interview questions, build an ATS-ready resume with AI, and tailor your application — all in one place.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-10">
                <Link
                  to="/jobs"
                  className="px-8 py-4 rounded-2xl font-bold text-blue-700 bg-white hover:bg-blue-50 transition-all shadow-xl hover:scale-[1.02] cursor-pointer"
                >
                  Explore Jobs
                </Link>
                <Link
                  to={resumeRoute}
                  className="px-8 py-4 rounded-2xl font-bold text-white border border-white/30 hover:bg-white/10 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-yellow-300" /> Build Resume with AI
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
