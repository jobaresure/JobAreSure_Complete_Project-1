import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { Eye, EyeOff, Building2, Briefcase, Mail, Lock, User, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils';

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone (E.164)'),
  password: z.string().min(8, 'Min 8 characters').max(72, 'Max 72 characters'),
  companyName: z.string().min(2, 'Company name must be at least 2 characters'),
  companyEmail: z.string().email('Enter a valid company email'),
});
type FormData = z.infer<typeof schema>;

function InputRow({ label, id, error, icon, children }: { label: string; id: string; error?: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>{label}</label>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }}>{icon}</div>
        {children}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function RegisterCompany() {
  const [showPassword, setShowPassword] = useState(false);
  const { registerCompany } = useAuth();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await registerCompany(data);
      toast.success('Company account created! Welcome aboard.');
      navigate('/dashboard/employer');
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
          <h2 className="text-4xl font-bold text-white mb-4">Hire top talent with ease</h2>
          <p className="text-blue-200 text-lg">Post jobs, review applicants, and build your dream team.</p>
          <div className="mt-8 space-y-4">
            {['Create & manage job postings', 'Access a pool of verified candidates', 'Streamlined application pipeline'].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-400/30 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-blue-300" />
                </div>
                <span className="text-blue-100">{item}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto" style={{ background: 'var(--color-background)' }}>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-md py-8">
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>Register your company</h1>
          <p className="text-sm mb-8" style={{ color: 'var(--color-muted-foreground)' }}>
            Already have an account? <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
          </p>

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="p-4 rounded-xl border" style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}>
              <p className="text-xs font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Your Details</p>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <InputRow label="First name" id="company-firstName" error={errors.firstName?.message} icon={<User className="w-4 h-4" />}>
                    <input {...register('firstName')} id="company-firstName" placeholder="Grace" className={inputClass} style={inputStyle} />
                  </InputRow>
                  <InputRow label="Last name" id="company-lastName" error={errors.lastName?.message} icon={<User className="w-4 h-4" />}>
                    <input {...register('lastName')} id="company-lastName" placeholder="Hopper" className={inputClass} style={inputStyle} />
                  </InputRow>
                </div>
                <InputRow label="Your Email" id="company-email" error={errors.email?.message} icon={<Mail className="w-4 h-4" />}>
                  <input {...register('email')} id="company-email" type="email" placeholder="grace@acme.com" className={inputClass} style={inputStyle} />
                </InputRow>
                <InputRow label="Phone" id="company-phone" error={errors.phone?.message} icon={<Phone className="w-4 h-4" />}>
                  <input {...register('phone')} id="company-phone" type="tel" placeholder="+919876500000" className={inputClass} style={inputStyle} />
                </InputRow>
                <InputRow label="Password" id="company-password" error={errors.password?.message} icon={<Lock className="w-4 h-4" />}>
                  <input {...register('password')} id="company-password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={`${inputClass} pr-12`} style={inputStyle} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: 'var(--color-muted-foreground)' }}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </InputRow>
              </div>
            </div>

            <div className="p-4 rounded-xl border" style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}>
              <p className="text-xs font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Company Details</p>
              <div className="space-y-3">
                <InputRow label="Company Name" id="company-name" error={errors.companyName?.message} icon={<Building2 className="w-4 h-4" />}>
                  <input {...register('companyName')} id="company-name" placeholder="Acme Corp" className={inputClass} style={inputStyle} />
                </InputRow>
                <InputRow label="Company Email" id="company-companyEmail" error={errors.companyEmail?.message} icon={<Mail className="w-4 h-4" />}>
                  <input {...register('companyEmail')} id="company-companyEmail" type="email" placeholder="hr@acme.com" className={inputClass} style={inputStyle} />
                </InputRow>
              </div>
            </div>

            <button
              type="submit"
              id="register-company-submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Building2 className="w-4 h-4" />}
              {isSubmitting ? 'Creating company…' : 'Register Company'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
