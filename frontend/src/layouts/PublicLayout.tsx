import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Building2, Menu, X, Sun, Moon, ChevronDown,
  LogIn, UserPlus, Search, Code2, GraduationCap,
  BookOpen, TrendingUp, Target, Award, Zap,
  Terminal, Database, Globe, Cloud, Brain, GitBranch,
  Cpu, Network, Shield, Container, ServerCog, BarChart3,
  FileCode2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getInitials } from '../utils';

/* ── Company list for mega menu ──────────────────────────────── */
const PRACTICE_COMPANIES = [
  { name: 'TCS', slug: 'tcs', color: '#1a73e8' },
  { name: 'Infosys', slug: 'infosys', color: '#007cc3' },
  { name: 'Wipro', slug: 'wipro', color: '#44167e' },
  { name: 'Accenture', slug: 'accenture', color: '#a100ff' },
  { name: 'Cognizant', slug: 'cognizant', color: '#1a4178' },
  { name: 'Capgemini', slug: 'capgemini', color: '#0070ad' },
  { name: 'Amazon', slug: 'amazon', color: '#ff9900' },
  { name: 'Microsoft', slug: 'microsoft', color: '#00a4ef' },
  { name: 'Google', slug: 'google', color: '#4285f4' },
  { name: 'Deloitte', slug: 'deloitte', color: '#86bc25' },
];

const PRACTICE_LANGUAGES = [
  { group: 'Languages', items: [
    { name: 'Python', slug: 'python' },
    { name: 'Java', slug: 'java' },
    { name: 'C++', slug: 'cpp' },
    { name: 'JavaScript', slug: 'javascript' },
    { name: 'SQL', slug: 'sql' },
  ]},
  { group: 'Web & Frameworks', items: [
    { name: 'React', slug: 'react' },
    { name: 'Node.js', slug: 'nodejs' },
    { name: 'HTML & CSS', slug: 'html-css' },
  ]},
  { group: 'CS Fundamentals', items: [
    { name: 'DSA', slug: 'dsa' },
    { name: 'OOP', slug: 'oop' },
    { name: 'DBMS', slug: 'dbms' },
    { name: 'OS', slug: 'operating-systems' },
    { name: 'CN', slug: 'computer-networks' },
  ]},
  { group: 'Tools & Cloud', items: [
    { name: 'Git', slug: 'git' },
    { name: 'Docker', slug: 'docker' },
    { name: 'AWS', slug: 'aws' },
  ]},
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [practiceMenuOpen, setPracticeMenuOpen] = useState(false);
  const [careerMenuOpen, setCareerMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const practiceRef = useRef<HTMLDivElement>(null);
  const careerRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const practiceTimeoutRef = useRef<any>(null);
  const careerTimeoutRef = useRef<any>(null);

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/dashboard/admin'
      : user?.role === 'COMPANY'
      ? '/dashboard/employer'
      : '/dashboard/seeker';

  // ── Scroll listener ───────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Close menus on route change ──────────────────────────────
  useEffect(() => {
    setMobileMenuOpen(false);
    setPracticeMenuOpen(false);
    setCareerMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // ── Close on outside click ────────────────────────────────────
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (practiceRef.current && !practiceRef.current.contains(e.target as Node)) {
        setPracticeMenuOpen(false);
      }
      if (careerRef.current && !careerRef.current.contains(e.target as Node)) {
        setCareerMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handlePracticeEnter = () => {
    clearTimeout(practiceTimeoutRef.current);
    setPracticeMenuOpen(true);
    setCareerMenuOpen(false);
  };
  const handlePracticeLeave = () => {
    practiceTimeoutRef.current = setTimeout(() => setPracticeMenuOpen(false), 150);
  };

  const handleCareerEnter = () => {
    clearTimeout(careerTimeoutRef.current);
    setCareerMenuOpen(true);
    setPracticeMenuOpen(false);
  };
  const handleCareerLeave = () => {
    careerTimeoutRef.current = setTimeout(() => setCareerMenuOpen(false), 150);
  };

  const isHeroPage = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
      {/* ── Floating Navbar ───────────────────────────────────────── */}
      <header
        className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-4 lg:px-6"
        style={{ paddingTop: scrolled ? '8px' : '12px', transition: 'padding-top 0.3s ease' }}
      >
        <nav
          className={`max-w-7xl mx-auto flex items-center justify-between h-14 px-4 sm:px-5 rounded-2xl transition-all duration-300 ${
            scrolled ? 'glass-navbar-scrolled' : 'glass-navbar'
          }`}
          role="navigation"
          aria-label="Main navigation"
        >
          {/* ── Logo ──────────────────────────────────────────────── */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0" aria-label="JobAreSure Home">
            <div className="w-8 h-8 rounded-xl bg-[#12120B] dark:bg-[#F3F3F2] flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Briefcase className="w-4 h-4 text-[#F3F3F2] dark:text-[#12120B]" />
            </div>
            <span className="font-bold text-[17px] tracking-tight hidden sm:inline">
              <span className="text-[#12120B] dark:text-[#F3F3F2]">JobAre</span>
              <span className="text-[#6C4938] dark:text-[#C4B2A5]">Sure</span>
            </span>
          </Link>

          {/* ── Desktop Nav Links ─────────────────────────────────── */}
          <div className="hidden lg:flex items-center gap-1">
            <NavLink
              to="/jobs"
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-[#12120B] text-[#F3F3F2] dark:bg-[#F3F3F2] dark:text-[#12120B]'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`
              }
              style={({ isActive }) => !isActive ? { color: 'var(--color-muted-foreground)' } : {}}
            >
              Find Jobs
            </NavLink>

            <NavLink
              to="/organizations"
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-[#12120B] text-[#F3F3F2] dark:bg-[#F3F3F2] dark:text-[#12120B]'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`
              }
              style={({ isActive }) => !isActive ? { color: 'var(--color-muted-foreground)' } : {}}
            >
              Companies
            </NavLink>

            <NavLink
              to={isAuthenticated ? '/dashboard/seeker/resume' : '/login'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-[#6C4938] text-white'
                    : 'text-[#6C4938] dark:text-[#C4B2A5] bg-[#6C4938]/10 hover:bg-[#6C4938]/15'
                }`
              }
            >
              ✨ AI Resume Builder
            </NavLink>

            {/* ── Practice Mega Menu ────────────────────────────────── */}
            <div
              ref={practiceRef}
              className="relative"
              onMouseEnter={handlePracticeEnter}
              onMouseLeave={handlePracticeLeave}
            >
              <button
                onClick={() => setPracticeMenuOpen(!practiceMenuOpen)}
                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer ${
                  practiceMenuOpen || location.pathname.startsWith('/practice')
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                style={!practiceMenuOpen && !location.pathname.startsWith('/practice') ? { color: 'var(--color-muted-foreground)' } : {}}
                aria-expanded={practiceMenuOpen}
                aria-haspopup="true"
              >
                Practice
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${practiceMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {practiceMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[640px] rounded-2xl border overflow-hidden z-50"
                    style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-float)' }}
                    onMouseEnter={handlePracticeEnter}
                    onMouseLeave={handlePracticeLeave}
                  >
                    <div className="grid grid-cols-2 divide-x" style={{ borderColor: 'var(--color-border)' }}>
                      {/* Company Based */}
                      <div className="p-4">
                        <div className="flex items-center gap-2 mb-3 px-2">
                          <Building2 className="w-4 h-4 text-blue-500" />
                          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Company Based</span>
                        </div>
                        <div className="space-y-0.5">
                          {PRACTICE_COMPANIES.map((company) => (
                            <Link
                              key={company.slug}
                              to={`/practice/company/${company.slug}`}
                              className="flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-all duration-150 hover:bg-black/5 dark:hover:bg-white/5"
                              style={{ color: 'var(--color-foreground)' }}
                            >
                              <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                                style={{ background: company.color }}
                              >
                                {company.name.charAt(0)}
                              </div>
                              {company.name}
                            </Link>
                          ))}
                        </div>
                        <Link
                          to="/practice"
                          className="flex items-center gap-1.5 mt-3 px-2.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          View all companies →
                        </Link>
                      </div>

                      {/* Languages & Tools */}
                      <div className="p-4">
                        <div className="flex items-center gap-2 mb-3 px-2">
                          <Code2 className="w-4 h-4 text-indigo-500" />
                          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Languages & Tools</span>
                        </div>
                        <div className="space-y-3">
                          {PRACTICE_LANGUAGES.map((group) => (
                            <div key={group.group}>
                              <p className="text-[11px] font-semibold uppercase tracking-wider px-2.5 mb-1" style={{ color: 'var(--color-muted-foreground)', opacity: 0.7 }}>
                                {group.group}
                              </p>
                              <div className="flex flex-wrap gap-1 px-1">
                                {group.items.map((item) => (
                                  <Link
                                    key={item.slug}
                                    to={`/practice/language/${item.slug}`}
                                    className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150 hover:bg-black/5 dark:hover:bg-white/5"
                                    style={{ color: 'var(--color-foreground)' }}
                                  >
                                    {item.name}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <Link
                          to="/practice"
                          className="flex items-center gap-1.5 mt-3 px-2.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          View all topics →
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ── Career Dropdown ────────────────────────────────── */}
            <div
              ref={careerRef}
              className="relative"
              onMouseEnter={handleCareerEnter}
              onMouseLeave={handleCareerLeave}
            >
              <button
                onClick={() => setCareerMenuOpen(!careerMenuOpen)}
                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer ${
                  careerMenuOpen
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                style={!careerMenuOpen ? { color: 'var(--color-muted-foreground)' } : {}}
                aria-expanded={careerMenuOpen}
                aria-haspopup="true"
              >
                Career
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${careerMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {careerMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-56 rounded-2xl border overflow-hidden z-50"
                    style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-float)' }}
                    onMouseEnter={handleCareerEnter}
                    onMouseLeave={handleCareerLeave}
                  >
                    <div className="p-2">
                      {[
                        { to: isAuthenticated ? '/dashboard/seeker/resume' : '/login', label: '✨ Resume AI Studio', icon: FileCode2, desc: 'ATS resume builder & AI polish' },
                        { to: '/practice', label: 'Interview Prep', icon: GraduationCap, desc: 'Practice questions' },
                        { to: '/jobs', label: 'Job Discovery', icon: Search, desc: 'Find opportunities' },
                        { to: '/organizations', label: 'Company Insights', icon: Building2, desc: 'Explore companies' },
                      ].map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="flex items-start gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: 'var(--color-muted)' }}>
                            <item.icon className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
                          </div>
                          <div>
                            <p className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>{item.label}</p>
                            <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{item.desc}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── Right Actions ─────────────────────────────────────── */}
          <div className="flex items-center gap-1.5">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl transition-all duration-200 hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {isAuthenticated && user ? (
              <div ref={userRef} className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-xl transition-all duration-200 hover:bg-black/5 dark:hover:bg-white/5"
                  aria-label="User menu"
                >
                  <div className="w-7 h-7 rounded-full gradient-primary flex items-center justify-center text-[11px] font-bold text-white">
                    {getInitials(`${user.email}`)}
                  </div>
                  <ChevronDown className="w-3 h-3 hidden sm:block" style={{ color: 'var(--color-muted-foreground)' }} />
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 top-full mt-2 w-52 rounded-2xl border overflow-hidden z-50"
                      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-float)' }}
                    >
                      <div className="px-3 py-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
                        <p className="text-xs font-medium truncate" style={{ color: 'var(--color-foreground)' }}>{user.email}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>{user.role === 'JOB_SEEKER' ? 'Job Seeker' : user.role === 'COMPANY' ? 'Employer' : 'Admin'}</p>
                      </div>
                      <div className="p-1.5">
                        <Link
                          to={dashboardPath}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 hover:bg-black/5 dark:hover:bg-white/5 w-full text-left"
                          style={{ color: 'var(--color-foreground)' }}
                        >
                          Dashboard
                        </Link>
                        <button
                          onClick={() => { setUserMenuOpen(false); logout(); }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 hover:bg-red-50 dark:hover:bg-red-900/15 w-full text-left text-red-600 dark:text-red-400 cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-1.5">
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn-primary text-[13px] py-2 px-4"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              className="lg:hidden p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{ color: 'var(--color-foreground)' }}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {/* ── Mobile Menu ──────────────────────────────────────────── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="lg:hidden overflow-hidden mt-2 rounded-2xl border max-w-7xl mx-auto"
              style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-float)' }}
            >
              <div className="p-3 space-y-0.5">
                <Link
                  to={isAuthenticated ? '/dashboard/seeker/resume' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5 text-blue-600 dark:text-blue-400"
                >
                  <FileCode2 className="w-4 h-4 text-blue-500" />
                  ✨ Resume AI Studio
                </Link>
                <Link
                  to="/jobs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <Search className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  Find Jobs
                </Link>
                <Link
                  to="/organizations"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <Building2 className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  Companies
                </Link>
                <Link
                  to="/practice"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <Code2 className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  Practice
                </Link>
                <Link
                  to="/practice"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <TrendingUp className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  Career
                </Link>

                {/* Mobile Practice submenu */}
                <div className="pt-2 mt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider px-3.5 mb-2" style={{ color: 'var(--color-muted-foreground)' }}>
                    Quick Practice
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {PRACTICE_COMPANIES.slice(0, 6).map((c) => (
                      <Link
                        key={c.slug}
                        to={`/practice/company/${c.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ color: 'var(--color-foreground)' }}
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>

                {!isAuthenticated && (
                  <div className="pt-3 mt-2 border-t space-y-1.5" style={{ borderColor: 'var(--color-border)' }}>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5" style={{ color: 'var(--color-foreground)' }}>
                      <LogIn className="w-4 h-4" /> Sign in
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn-primary w-full justify-center py-2.5">
                      <UserPlus className="w-4 h-4" /> Get Started
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Spacer for fixed navbar ──────────────────────────────── */}
      <div style={{ height: isHeroPage ? '0' : '76px' }} />

      {/* ── Page content ─────────────────────────────────────────── */}
      <main className="flex-1">{children}</main>

      {/* ── Footer ────────────────────────────────────────────────── */}
      <footer
        className="border-t mt-20"
        style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
            {/* Brand */}
            <div className="md:col-span-2 space-y-4">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#12120B] text-white flex items-center justify-center shadow-md">
                  <Briefcase className="w-4 h-4" />
                </div>
                <span className="font-bold text-lg text-[#12120B] dark:text-[#F3F3F2]">JobAre<span className="text-[#6C4938]">Sure</span></span>
              </Link>
              <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                The modern verified job marketplace connecting job seekers, recruitment workflows, and AI resume intelligence under one unified platform.
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#35452F]">
                <span className="w-2 h-2 rounded-full bg-[#35452F] animate-pulse" /> Platform Active & Verified
              </div>
            </div>

            {/* Links */}
            {[
              {
                title: 'For Job Seekers',
                links: [
                  { label: 'Find Jobs', to: '/jobs' },
                  { label: 'Companies', to: '/organizations' },
                  { label: 'AI Resume Builder', to: '/dashboard/seeker/resume' },
                  { label: 'Register', to: '/register' },
                ],
              },
              {
                title: 'Practice & Prep',
                links: [
                  { label: 'Company Practice', to: '/practice' },
                  { label: 'Languages & Tools', to: '/practice' },
                  { label: 'Interview Prep', to: '/practice' },
                ],
              },
              {
                title: 'For Employers',
                links: [
                  { label: 'Post a Job', to: '/register/company' },
                  { label: 'Employer Dashboard', to: '/login' },
                ],
              },
            ].map(({ title, links }) => (
              <div key={title} className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#12120B] dark:text-[#F3F3F2]">{title}</h4>
                <ul className="space-y-2">
                  {links.map(({ label, to }) => (
                    <li key={label}>
                      <Link to={to} className="text-sm transition-colors hover:text-[#6C4938] dark:hover:text-[#C4B2A5]" style={{ color: 'var(--color-muted-foreground)' }}>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t flex flex-col sm:flex-row justify-between items-center gap-4 text-xs" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
            <p>© 2026 JobAreSure Inc. All rights reserved.</p>
            <p className="font-medium text-[#6C4938]">Designed for modern careers & hiring.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
