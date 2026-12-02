import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { Eye, EyeOff, UserPlus, Briefcase, Mail, Lock, User, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number (E.164 format)'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match',
});
type FormData = z.infer<typeof schema>;

function FormField({ label, id, error, children }: { label: string; id: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function RegisterSeeker() {
  const [showPassword, setShowPassword] = useState(false);
  const { registerJobSeeker } = useAuth();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const { confirmPassword: _, ...payload } = data;
      await registerJobSeeker(payload);
      toast.success('Account created! Welcome to JobAreSure.');
      navigate('/dashboard/seeker');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const inputClass = "w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";
  const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-5/12 gradient-hero flex-col justify-center p-12">
        <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
          <Link to="/" className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">JobAreSure</span>
          </Link>
          <h2 className="text-4xl font-bold text-white mb-4">Start your career journey</h2>
          <p className="text-blue-200 text-lg">Join thousands of professionals finding their dream jobs every day.</p>
        </motion.div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto" style={{ background: 'var(--color-background)' }}>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-md py-8">
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>Create account</h1>
          <p className="text-sm mb-8" style={{ color: 'var(--color-muted-foreground)' }}>
            Already have an account? <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
          </p>

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="First name" id="reg-firstName" error={errors.firstName?.message}>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  <input {...register('firstName')} id="reg-firstName" placeholder="Ada" className={inputClass} style={inputStyle} />
                </div>
              </FormField>
              <FormField label="Last name" id="reg-lastName" error={errors.lastName?.message}>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                  <input {...register('lastName')} id="reg-lastName" placeholder="Lovelace" className={inputClass} style={inputStyle} />
                </div>
              </FormField>
            </div>

            <FormField label="Email" id="reg-email" error={errors.email?.message}>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('email')} id="reg-email" type="email" placeholder="ada@example.com" className={inputClass} style={inputStyle} />
              </div>
            </FormField>

            <FormField label="Phone" id="reg-phone" error={errors.phone?.message}>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('phone')} id="reg-phone" type="tel" placeholder="+919876543210" className={inputClass} style={inputStyle} />
              </div>
            </FormField>

            <FormField label="Password" id="reg-password" error={errors.password?.message}>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('password')} id="reg-password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={`${inputClass} pr-12`} style={inputStyle} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: 'var(--color-muted-foreground)' }}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            <FormField label="Confirm password" id="reg-confirm" error={errors.confirmPassword?.message}>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('confirmPassword')} id="reg-confirm" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={inputClass} style={inputStyle} />
              </div>
            </FormField>

            <button
              type="submit"
              id="register-seeker-submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <UserPlus className="w-4 h-4" />}
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-xs text-center" style={{ color: 'var(--color-muted-foreground)' }}>
            By creating an account, you agree to our Terms of Service and Privacy Policy.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
