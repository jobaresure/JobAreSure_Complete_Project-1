import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { Mail, ArrowLeft, Briefcase, KeyRound, Eye, EyeOff, Lock } from 'lucide-react';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../utils';

// ── Forgot Password ────────────────────────────────────────────────────────────
const forgotSchema = z.object({
  email: z.string().email('Enter a valid email'),
});

export function ForgotPassword() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);

  const onSubmit = async ({ email }: z.infer<typeof forgotSchema>) => {
    try {
      await authService.forgotPassword({ email });
      setSent(true);
      toast.success('Reset code sent to your email');
      setTimeout(() => navigate(`/reset-password?email=${encodeURIComponent(email)}`), 2000);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--color-background)' }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm mb-8 hover:text-blue-600 transition-colors" style={{ color: 'var(--color-muted-foreground)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>
        <div className="card p-8">
          <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-5">
            <KeyRound className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-foreground)' }}>Forgot password?</h1>
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted-foreground)' }}>
            Enter your email and we'll send you a reset code.
          </p>
          {sent ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                <Mail className="w-6 h-6 text-green-600" />
              </div>
              <p className="font-medium" style={{ color: 'var(--color-foreground)' }}>Check your inbox</p>
              <p className="text-sm mt-1" style={{ color: 'var(--color-muted-foreground)' }}>Redirecting you to enter the code…</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  <input {...register('email')} id="forgot-email" type="email" placeholder="ada@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
              </div>
              <button type="submit" id="forgot-submit" disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-60">
                {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
                {isSubmitting ? 'Sending…' : 'Send Reset Code'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ── Reset Password ─────────────────────────────────────────────────────────────
const resetSchema = z.object({
  email: z.string().email('Required'),
  code: z.string().min(6, 'Enter the 6-digit code'),
  newPassword: z.string().min(8, 'Min 8 characters').max(72),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export function ResetPassword() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const defaultEmail = new URLSearchParams(window.location.search).get('email') ?? '';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: defaultEmail },
  });

  const onSubmit = async ({ confirmPassword: _, ...data }: z.infer<typeof resetSchema>) => {
    try {
      await authService.resetPassword(data);
      toast.success('Password reset! Please sign in with your new password.');
      navigate('/login');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const inputClass = "w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";
  const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--color-background)' }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm mb-8 hover:text-blue-600 transition-colors" style={{ color: 'var(--color-muted-foreground)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>
        <div className="card p-8">
          <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-5">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-foreground)' }}>Reset password</h1>
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted-foreground)' }}>Enter the code from your email and choose a new password.</p>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('email')} id="reset-email" type="email" className={inputClass} style={inputStyle} />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Reset Code</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('code')} id="reset-code" placeholder="123456" maxLength={6} className={inputClass} style={inputStyle} />
              </div>
              {errors.code && <p className="mt-1 text-xs text-red-500">{errors.code.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('newPassword')} id="reset-newPassword" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={`${inputClass} pr-12`} style={inputStyle} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: 'var(--color-muted-foreground)' }}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.newPassword && <p className="mt-1 text-xs text-red-500">{errors.newPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('confirmPassword')} id="reset-confirm" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={inputClass} style={inputStyle} />
              </div>
              {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>}
            </div>
            <button type="submit" id="reset-submit" disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-60">
              {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
              {isSubmitting ? 'Resetting…' : 'Reset Password'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
