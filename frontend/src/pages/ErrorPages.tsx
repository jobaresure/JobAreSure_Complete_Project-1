import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ArrowLeft } from 'lucide-react';

export function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 gradient-hero">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="text-8xl font-black text-white/10 mb-2 select-none">404</div>
        <h1 className="text-3xl font-bold text-white mb-3">Page Not Found</h1>
        <p className="text-blue-200 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white gradient-primary shadow-lg transition-opacity hover:opacity-90"
          >
            <Home className="w-4 h-4" /> Go Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold border border-white/20 text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 gradient-hero">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="text-8xl font-black text-white/10 mb-2 select-none">403</div>
        <h1 className="text-3xl font-bold text-white mb-3">Access Forbidden</h1>
        <p className="text-blue-200 mb-8">You don't have permission to access this page.</p>
        <Link to="/" className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white gradient-primary shadow-lg transition-opacity hover:opacity-90 inline-flex mx-auto">
          <Home className="w-4 h-4" /> Go Home
        </Link>
      </motion.div>
    </div>
  );
}

export function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 gradient-hero">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="text-8xl font-black text-white/10 mb-2 select-none">401</div>
        <h1 className="text-3xl font-bold text-white mb-3">Unauthorized</h1>
        <p className="text-blue-200 mb-8">Please sign in to access this page.</p>
        <Link to="/login" className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white gradient-primary shadow-lg transition-opacity hover:opacity-90 inline-flex mx-auto">
          Sign In
        </Link>
      </motion.div>
    </div>
  );
}
