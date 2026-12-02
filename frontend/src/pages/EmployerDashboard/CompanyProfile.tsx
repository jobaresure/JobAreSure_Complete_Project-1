import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Save, Building2, Globe } from 'lucide-react';
import { companyProfileService } from '../../services/companyProfileService';
import { ProfileSkeleton } from '../../components/LoadingSkeleton';
import { getErrorMessage } from '../../utils';
import { CompanySize } from '../../types';

const COMPANY_SIZE_OPTIONS: { value: CompanySize; label: string }[] = [
  { value: 'SIZE_1_10', label: '1–10 employees' },
  { value: 'SIZE_11_50', label: '11–50 employees' },
  { value: 'SIZE_51_200', label: '51–200 employees' },
  { value: 'SIZE_201_500', label: '201–500 employees' },
  { value: 'SIZE_500_PLUS', label: '500+ employees' },
];

const schema = z.object({
  industry: z.string().optional(),
  companySize: z.enum(['SIZE_1_10', 'SIZE_11_50', 'SIZE_51_200', 'SIZE_201_500', 'SIZE_500_PLUS']).optional(),
  description: z.string().max(500).optional(),
  about: z.string().max(2000).optional(),
  headquartersLocation: z.string().optional(),
  foundedYear: z.coerce.number().min(1800).max(2030).optional(),
  website: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  twitterUrl: z.string().url().optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

const inputClass = 'w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

export function EmployerCompanyProfile() {
  const qc = useQueryClient();
  const { data: company, isLoading } = useQuery({
    queryKey: ['company-profile'],
    queryFn: companyProfileService.getCompanyProfile,
  });

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    values: company ? {
      industry: company.industry ?? '',
      companySize: company.companySize ?? undefined,
      description: company.description ?? '',
      about: company.about ?? '',
      headquartersLocation: company.headquartersLocation ?? '',
      foundedYear: company.foundedYear ?? undefined,
      website: company.website ?? '',
      linkedinUrl: company.linkedinUrl ?? '',
      twitterUrl: company.twitterUrl ?? '',
    } : undefined,
  });

  const mutation = useMutation({
    mutationFn: companyProfileService.updateCompanyProfile,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['company-profile'] }); toast.success('Company profile updated!'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) return <ProfileSkeleton />;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Company Profile</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
          {company?.companyName} · {company?.isVerified ? '✓ Verified' : 'Not Verified'}
        </p>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d as any))} className="space-y-5">
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Company Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Industry</label>
              <input {...register('industry')} className={inputClass} style={inputStyle} placeholder="Technology" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Company Size</label>
              <select {...register('companySize')} className={inputClass} style={inputStyle}>
                <option value="">Select size…</option>
                {COMPANY_SIZE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Headquarters</label>
              <input {...register('headquartersLocation')} className={inputClass} style={inputStyle} placeholder="Bengaluru, India" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Founded Year</label>
              <input {...register('foundedYear')} type="number" className={inputClass} style={inputStyle} placeholder="2010" />
              {errors.foundedYear && <p className="mt-1 text-xs text-red-500">{errors.foundedYear.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Short Description</label>
            <textarea {...register('description')} rows={2} className={`${inputClass} resize-none`} style={inputStyle} placeholder="One-liner about your company…" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>About</label>
            <textarea {...register('about')} rows={4} className={`${inputClass} resize-none`} style={inputStyle} placeholder="Detailed description of your company, culture, and values…" />
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>Links</h2>
          {[
            { id: 'website', label: 'Website', icon: Globe, placeholder: 'https://company.com' },
            { id: 'linkedinUrl', label: 'LinkedIn', icon: Globe, placeholder: 'https://linkedin.com/company/…' },
            { id: 'twitterUrl', label: 'Twitter / X', icon: Globe, placeholder: 'https://twitter.com/…' },
          ].map(({ id, label, icon: Icon, placeholder }) => (
            <div key={id}>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>{label}</label>
              <div className="relative">
                <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <input {...register(id as keyof FormData)} className={`${inputClass} pl-10`} style={inputStyle} placeholder={placeholder} />
              </div>
              {(errors as Record<string, { message?: string }>)[id] && <p className="mt-1 text-xs text-red-500">{(errors as Record<string, { message?: string }>)[id]?.message}</p>}
            </div>
          ))}
        </div>

        <button type="submit" id="company-profile-save" disabled={mutation.isPending}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-50">
          {mutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {mutation.isPending ? 'Saving…' : 'Save Company Profile'}
        </button>
      </form>
    </div>
  );
}

// ── Employer personal profile ──────────────────────────────────────────────────
const employerSchema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
});
type EmployerFormData = z.infer<typeof employerSchema>;

export function EmployerMyProfile() {
  const qc = useQueryClient();
  const { data: employer, isLoading } = useQuery({
    queryKey: ['my-employer'],
    queryFn: companyProfileService.getMyEmployer,
  });

  const { register, handleSubmit, formState: { errors } } = useForm<EmployerFormData>({
    resolver: zodResolver(employerSchema) as any,
    values: employer ? {
      firstName: employer.firstName,
      lastName: employer.lastName,
      phone: employer.phone ?? '',
      jobTitle: employer.jobTitle ?? '',
      department: employer.department ?? '',
    } : undefined,
  });

  const mutation = useMutation({
    mutationFn: companyProfileService.updateMyEmployer,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-employer'] }); toast.success('Profile updated!'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) return <ProfileSkeleton />;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>My Employer Profile</h1>
      <form onSubmit={handleSubmit((d) => mutation.mutate(d as any))} className="space-y-5">
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>First Name *</label><input {...register('firstName')} className={inputClass} style={inputStyle} />{errors.firstName && <p className="mt-1 text-xs text-red-500">{errors.firstName.message}</p>}</div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Last Name *</label><input {...register('lastName')} className={inputClass} style={inputStyle} /></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Phone</label><input {...register('phone')} className={inputClass} style={inputStyle} placeholder="+91…" /></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Job Title</label><input {...register('jobTitle')} className={inputClass} style={inputStyle} placeholder="HR Manager" /></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Department</label><input {...register('department')} className={inputClass} style={inputStyle} placeholder="Talent Acquisition" /></div>
          </div>
        </div>
        <button type="submit" id="employer-profile-save" disabled={mutation.isPending}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-50">
          {mutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          Save Profile
        </button>
      </form>
    </div>
  );
}
