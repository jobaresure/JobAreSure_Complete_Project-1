import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Building2, PlusCircle, List,
  Users, BarChart2, Settings, LogOut, Menu, X,
  Sun, Moon, Briefcase, User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getInitials } from '../utils';

const NAV_ITEMS = [
  { to: '/dashboard/employer', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/employer/company', label: 'Company Profile', icon: Building2 },
  { to: '/dashboard/employer/profile', label: 'My Profile', icon: User },
  { to: '/dashboard/employer/create-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/dashboard/employer/jobs', label: 'Manage Jobs', icon: List },
  { to: '/dashboard/employer/applicants', label: 'Applicants', icon: Users },
  { to: '/dashboard/employer/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/dashboard/employer/settings', label: 'Settings', icon: Settings },
];

function Sidebar({ onClose }: { onClose?: () => void }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex flex-col h-full" style={{ background: theme === 'dark' ? '#0f172a' : '#ffffff', borderRight: '1px solid var(--color-border)' }}>
      <div className="h-16 flex items-center justify-between px-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center">
            <Briefcase className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-sm text-gradient">JobAreSure</span>
        </Link>
        {onClose && <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" style={{ color: 'var(--color-muted-foreground)' }}><X className="w-4 h-4" /></button>}
      </div>
      <div className="px-4 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-sm font-bold text-white shrink-0">
            {getInitials(user?.email ?? 'E')}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--color-foreground)' }}>{user?.email}</p>
            <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Employer</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-2 px-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to} to={to} end={end} onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-all ${
                isActive ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
              }`
            }
            style={({ isActive }) => !isActive ? { color: 'var(--color-muted-foreground)' } : {}}
          >
            <Icon className="w-4 h-4 shrink-0" /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t space-y-1" style={{ borderColor: 'var(--color-border)' }}>
        <button onClick={toggleTheme} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800" style={{ color: 'var(--color-muted-foreground)' }}>
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-left text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );
}

export function EmployerDashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-background)' }}>
      <aside className="hidden lg:block w-64 shrink-0"><Sidebar /></aside>
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed left-0 top-0 h-full w-64 z-50 lg:hidden">
              <Sidebar onClose={() => setSidebarOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b shrink-0 glass" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" style={{ color: 'var(--color-foreground)' }}><Menu className="w-5 h-5" /></button>
            <div className="hidden lg:block"><h1 className="text-sm font-semibold" style={{ color: 'var(--color-foreground)' }}>Employer Dashboard</h1></div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
            <Link to="/dashboard/employer/create-job" className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90">
              <PlusCircle className="w-4 h-4" /> Post Job
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
