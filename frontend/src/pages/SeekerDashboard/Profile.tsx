import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Save, User, MapPin, DollarSign, Globe, Phone } from 'lucide-react';
import { profileService } from '../../services/profileService';
import { ProfileSkeleton } from '../../components/LoadingSkeleton';
import { getErrorMessage } from '../../utils';
import { NoticePeriod } from '../../types';

const NOTICE_PERIOD_OPTIONS: { value: NoticePeriod; label: string }[] = [
  { value: 'immediate', label: 'Immediate' },
  { value: 'days15', label: '15 Days' },
  { value: 'days30', label: '30 Days' },
  { value: 'days60', label: '60 Days' },
  { value: 'days90', label: '90 Days' },
];

const schema = z.object({
  headline: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  currentLocation: z.string().max(100).optional(),
  totalExperienceYears: z.coerce.number().min(0).max(50).optional(),
  expectedSalary: z.coerce.number().min(0).optional(),
  currency: z.string().optional(),
  resumeUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  portfolioUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  linkedinUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  githubUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  noticePeriod: z.enum(['immediate', 'days15', 'days30', 'days60', 'days90']).optional(),
  isActivelyLooking: z.boolean().optional(),
});
type FormData = z.infer<typeof schema>;

function Field({ label, id, error, children }: { label: string; id: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

const inputClass = 'w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

export function SeekerProfile() {
  const qc = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: profileService.getMyProfile,
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
  });

  useEffect(() => {
    if (profile) {
      reset({
        headline: profile.headline ?? '',
        bio: profile.bio ?? '',
        currentLocation: profile.currentLocation ?? '',
        totalExperienceYears: profile.totalExperienceYears ?? undefined,
        expectedSalary: profile.expectedSalary ?? undefined,
        currency: profile.currency ?? 'INR',
        resumeUrl: profile.resumeUrl ?? '',
        portfolioUrl: profile.portfolioUrl ?? '',
        linkedinUrl: profile.linkedinUrl ?? '',
        githubUrl: profile.githubUrl ?? '',
        noticePeriod: profile.noticePeriod ?? undefined,
        isActivelyLooking: profile.isActivelyLooking,
      });
    }
  }, [profile, reset]);

  const mutation = useMutation({
    mutationFn: profileService.updateMyProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-profile'] });
      toast.success('Profile updated!');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const onSubmit = (data: FormData) => mutation.mutate(data as any);

  if (isLoading) return <ProfileSkeleton />;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--color-foreground)' }}>My Profile</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
          Profile strength: <span className="text-blue-600 font-medium">{profile?.profileCompleted ?? 0}%</span>
        </p>
        {/* Progress bar */}
        <div className="mt-2 h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${profile?.profileCompleted ?? 0}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full gradient-primary rounded-full"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Basic info */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Basic Info</h2>

          <Field label="Professional Headline" id="headline" error={errors.headline?.message}>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
              <input {...register('headline')} id="headline" placeholder="e.g. Senior Backend Engineer" className={`${inputClass} pl-10`} style={inputStyle} />
            </div>
          </Field>

          <Field label="Bio" id="bio" error={errors.bio?.message}>
            <textarea {...register('bio')} id="bio" rows={3} placeholder="Tell employers about yourself…" className={`${inputClass} resize-none`} style={inputStyle} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Location" id="currentLocation" error={errors.currentLocation?.message}>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('currentLocation')} id="currentLocation" placeholder="City, Country" className={`${inputClass} pl-10`} style={inputStyle} />
              </div>
            </Field>
            <Field label="Experience (years)" id="totalExperienceYears" error={errors.totalExperienceYears?.message}>
              <input {...register('totalExperienceYears')} id="totalExperienceYears" type="number" step="0.5" placeholder="5" className={inputClass} style={inputStyle} />
            </Field>
          </div>
        </div>

        {/* Salary & preferences */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Salary & Preferences</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Expected Salary" id="expectedSalary" error={errors.expectedSalary?.message}>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register('expectedSalary')} id="expectedSalary" type="number" placeholder="2500000" className={`${inputClass} pl-10`} style={inputStyle} />
              </div>
            </Field>
            <Field label="Currency" id="currency" error={errors.currency?.message}>
              <select {...register('currency')} id="currency" className={inputClass} style={inputStyle}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Notice Period" id="noticePeriod" error={errors.noticePeriod?.message}>
              <select {...register('noticePeriod')} id="noticePeriod" className={inputClass} style={inputStyle}>
                <option value="">Select…</option>
                {NOTICE_PERIOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field label="" id="isActivelyLooking" error="">
              <div className="flex items-center gap-2 mt-7">
                <input {...register('isActivelyLooking')} id="isActivelyLooking" type="checkbox" className="w-4 h-4 rounded accent-blue-600" />
                <label htmlFor="isActivelyLooking" className="text-sm" style={{ color: 'var(--color-foreground)' }}>Actively looking for jobs</label>
              </div>
            </Field>
          </div>
        </div>

        {/* Links */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Links</h2>
          {[
            { id: 'resumeUrl', label: 'Resume URL', icon: Globe, placeholder: 'https://drive.google.com/…' },
            { id: 'portfolioUrl', label: 'Portfolio', icon: Globe, placeholder: 'https://portfolio.dev' },
            { id: 'linkedinUrl', label: 'LinkedIn', icon: Globe, placeholder: 'https://linkedin.com/in/…' },
            { id: 'githubUrl', label: 'GitHub', icon: Globe, placeholder: 'https://github.com/…' },
          ].map(({ id, label, icon: Icon, placeholder }) => (
            <Field key={id} label={label} id={id} error={(errors as Record<string, { message?: string }>)[id]?.message}>
              <div className="relative">
                <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register(id as keyof FormData)} id={id} placeholder={placeholder} className={`${inputClass} pl-10`} style={inputStyle} />
              </div>
            </Field>
          ))}
        </div>

        <button
          type="submit"
          id="profile-save-btn"
          disabled={isSubmitting || mutation.isPending || !isDirty}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutation.isPending ? 'Saving…' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
