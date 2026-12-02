import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { Send, Sparkles, AlertCircle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { companyProfileService } from '../../services/companyProfileService';
import { jobService } from '../../services/jobService';
import { recruiterAiService, QualityAuditResult } from '../../services/recruiterAiService';
import { getErrorMessage } from '../../utils';

const schema = z.object({
  jobTitle: z.string().min(1, 'Job title is required'),
  jobType: z.enum(['full_time', 'part_time', 'contract', 'internship']),
  workMode: z.enum(['remote', 'hybrid', 'onsite']),
  location: z.string().optional(),
  jobDescription: z.string().min(30, 'Description must be at least 30 characters'),
  responsibilities: z.string().optional(),
  requirements: z.string().optional(),
  preferredQualifications: z.string().optional(),
  benefits: z.string().optional(),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  isSalaryVisible: z.boolean().optional(),
  experienceMin: z.coerce.number().min(0).optional(),
  experienceMax: z.coerce.number().min(0).optional(),
  applicationDeadline: z.string().optional(),
  numberOfOpenings: z.coerce.number().min(1).default(1),
  seniorityLevel: z.enum(['entry', 'mid', 'senior', 'lead', 'manager']).optional(),
  educationLevel: z.enum(['high_school', 'bachelors', 'masters', 'phd']).optional(),
  isFeatured: z.boolean().optional(),
  isUrgent: z.boolean().optional(),
});
type FormData = z.infer<typeof schema>;

const inputClass = 'w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5 space-y-4">
      <h2 className="font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, id, error, required, children }: { label: string; id: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function CreateJob() {
  const navigate = useNavigate();
  const { data: company } = useQuery({ queryKey: ['company-profile'], queryFn: companyProfileService.getCompanyProfile });
  const { data: employer } = useQuery({ queryKey: ['my-employer'], queryFn: companyProfileService.getMyEmployer });

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [auditResult, setAuditResult] = useState<QualityAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  const { register, handleSubmit, setValue, getValues, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      jobType: 'full_time',
      workMode: 'onsite',
      numberOfOpenings: 1,
      isSalaryVisible: true,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      jobService.createJob({
        ...data,
        organizationId: company!.id,
        postedBy: employer!.id,
      } as any),
    onSuccess: () => {
      toast.success('Job posted successfully!');
      navigate(`/dashboard/employer/jobs`);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Please enter a description for the AI assistant');
      return;
    }
    setIsGeneratingAi(true);
    try {
      const generated = await recruiterAiService.generateJobFromPrompt(aiPrompt);
      if (generated.title) setValue('jobTitle', generated.title);
      if (generated.description) setValue('jobDescription', generated.description);
      if (generated.requirements) setValue('requirements', generated.requirements);
      if (generated.location) setValue('location', generated.location);
      if (generated.salary_min) setValue('salaryMin', generated.salary_min);
      if (generated.salary_max) setValue('salaryMax', generated.salary_max);
      if (generated.experience_min) setValue('experienceMin', generated.experience_min);
      if (generated.experience_max) setValue('experienceMax', generated.experience_max);
      
      toast.success('✨ Job details generated! Review and edit below before publishing.');
      setAiModalOpen(false);
      setAiPrompt('');
    } catch (err: any) {
      toast.error('AI Job generation failed: ' + getErrorMessage(err));
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleRunAudit = async () => {
    const vals = getValues();
    if (!vals.jobTitle || !vals.jobDescription) {
      toast.error('Please enter title and description first');
      return;
    }
    setIsAuditing(true);
    try {
      const res = await recruiterAiService.auditJobQuality({
        title: vals.jobTitle,
        description: vals.jobDescription,
        requirements: vals.requirements,
        salary_min: vals.salaryMin,
        salary_max: vals.salaryMax,
        experience_min: vals.experienceMin,
        location: vals.location,
      });
      setAuditResult(res);
      toast.success(`AI Audit Complete: Quality Score ${res.score}/100`);
    } catch (err: any) {
      toast.error('AI Audit failed: ' + getErrorMessage(err));
    } finally {
      setIsAuditing(false);
    }
  };

  const onSubmit = (data: FormData) => {
    if (!company || !employer) { toast.error('Company profile not loaded'); return; }
    mutation.mutate(data);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Post a New Job</h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Fill in the details or use AI Assistant to build a professional job posting</p>
        </div>
        <button
          type="button"
          onClick={() => setAiModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white gradient-primary hover:opacity-90 shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          ✨ Create with AI
        </button>
      </div>

      {/* AI Prompt Modal */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="card p-6 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-400 font-semibold">
                <Sparkles className="w-5 h-5" />
                <span>AI Recruiter Job Posting Agent</span>
              </div>
              <button type="button" onClick={() => setAiModalOpen(false)} className="p-1 rounded bg-gray-800 text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Describe what kind of candidate you're looking for in natural language. Our AI will structure the job title, description, skills, salary range, and requirements.
            </p>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              rows={4}
              placeholder="e.g. We need a Senior Python Developer in Bangalore, 3+ years experience, hybrid mode, salary 12-18 LPA, experience with Django, PostgreSQL, and AWS..."
              className="w-full px-3 py-2 rounded-xl border bg-gray-900 border-gray-700 text-sm outline-none text-white focus:border-blue-500"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-700 text-gray-300 hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAiGenerate}
                disabled={isGeneratingAi}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white gradient-primary hover:opacity-90 disabled:opacity-50"
              >
                {isGeneratingAi ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isGeneratingAi ? 'Generating...' : 'Generate Job Content'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Banner */}
      {auditResult && (
        <div className={`p-4 rounded-xl border space-y-2 ${auditResult.score >= 80 ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-amber-950/40 border-amber-500/40 text-amber-200'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm">
              {auditResult.score >= 80 ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <ShieldAlert className="w-5 h-5 text-amber-400" />}
              <span>AI Job Quality Audit Score: {auditResult.score}/100 ({auditResult.grade})</span>
            </div>
            <button type="button" onClick={() => setAuditResult(null)} className="text-xs underline text-gray-400">Dismiss</button>
          </div>
          {auditResult.missing_fields.length > 0 && (
            <p className="text-xs">⚠️ <strong>Missing Fields:</strong> {auditResult.missing_fields.join(', ')}</p>
          )}
          {auditResult.warnings.length > 0 && (
            <p className="text-xs">⚡ <strong>Warnings:</strong> {auditResult.warnings.join(' | ')}</p>
          )}
          {auditResult.suggestions.length > 0 && (
            <p className="text-xs">💡 <strong>Suggestions:</strong> {auditResult.suggestions.join(' | ')}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <SectionCard title="Basic Information">
          <Field label="Job Title" id="jobTitle" error={errors.jobTitle?.message} required>
            <input {...register('jobTitle')} id="jobTitle" placeholder="e.g. Senior Backend Engineer" className={inputClass} style={inputStyle} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Job Type" id="jobType" error={errors.jobType?.message} required>
              <select {...register('jobType')} id="jobType" className={inputClass} style={inputStyle}>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </Field>
            <Field label="Work Mode" id="workMode" error={errors.workMode?.message} required>
              <select {...register('workMode')} id="workMode" className={inputClass} style={inputStyle}>
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </Field>
            <Field label="Location" id="location" error={undefined}>
              <input {...register('location')} id="location" placeholder="Bengaluru, India" className={inputClass} style={inputStyle} />
            </Field>
            <Field label="Number of Openings" id="numberOfOpenings" error={errors.numberOfOpenings?.message}>
              <input {...register('numberOfOpenings')} id="numberOfOpenings" type="number" min="1" className={inputClass} style={inputStyle} />
            </Field>
          </div>
        </SectionCard>

        <SectionCard title="Job Description">
          <Field label="Description" id="jobDescription" error={errors.jobDescription?.message} required>
            <textarea {...register('jobDescription')} id="jobDescription" rows={6} placeholder="Describe the role, company context, and what makes this opportunity exciting…" className={`${inputClass} resize-y`} style={inputStyle} />
          </Field>
          <Field label="Responsibilities" id="responsibilities" error={undefined}>
            <textarea {...register('responsibilities')} id="responsibilities" rows={4} placeholder="• Lead backend API development&#10;• Collaborate with frontend teams…" className={`${inputClass} resize-y`} style={inputStyle} />
          </Field>
          <Field label="Requirements" id="requirements" error={undefined}>
            <textarea {...register('requirements')} id="requirements" rows={4} placeholder="• 3+ years of Java experience&#10;• Strong knowledge of Spring Boot…" className={`${inputClass} resize-y`} style={inputStyle} />
          </Field>
          <Field label="Preferred Qualifications" id="preferredQualifications" error={undefined}>
            <textarea {...register('preferredQualifications')} id="preferredQualifications" rows={3} placeholder="Nice-to-have skills and experience…" className={`${inputClass} resize-y`} style={inputStyle} />
          </Field>
          <Field label="Benefits" id="benefits" error={undefined}>
            <textarea {...register('benefits')} id="benefits" rows={3} placeholder="Health insurance, flexible hours, stock options…" className={`${inputClass} resize-y`} style={inputStyle} />
          </Field>
        </SectionCard>

        <SectionCard title="Salary & Experience">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min Salary (₹)" id="salaryMin" error={undefined}>
              <input {...register('salaryMin')} id="salaryMin" type="number" placeholder="1500000" className={inputClass} style={inputStyle} />
            </Field>
            <Field label="Max Salary (₹)" id="salaryMax" error={undefined}>
              <input {...register('salaryMax')} id="salaryMax" type="number" placeholder="2500000" className={inputClass} style={inputStyle} />
            </Field>
            <Field label="Min Experience (years)" id="experienceMin" error={undefined}>
              <input {...register('experienceMin')} id="experienceMin" type="number" min="0" placeholder="3" className={inputClass} style={inputStyle} />
            </Field>
            <Field label="Max Experience (years)" id="experienceMax" error={undefined}>
              <input {...register('experienceMax')} id="experienceMax" type="number" min="0" placeholder="7" className={inputClass} style={inputStyle} />
            </Field>
            <Field label="Seniority Level" id="seniorityLevel" error={undefined}>
              <select {...register('seniorityLevel')} id="seniorityLevel" className={inputClass} style={inputStyle}>
                <option value="">Select…</option>
                <option value="entry">Entry Level</option>
                <option value="mid">Mid Level</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
                <option value="manager">Manager</option>
              </select>
            </Field>
            <Field label="Education Level" id="educationLevel" error={undefined}>
              <select {...register('educationLevel')} id="educationLevel" className={inputClass} style={inputStyle}>
                <option value="">Any</option>
                <option value="high_school">High School</option>
                <option value="bachelors">Bachelor's</option>
                <option value="masters">Master's</option>
                <option value="phd">PhD</option>
              </select>
            </Field>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input {...register('isSalaryVisible')} type="checkbox" id="isSalaryVisible" className="w-4 h-4 rounded accent-blue-600" />
            <label htmlFor="isSalaryVisible" className="text-sm" style={{ color: 'var(--color-foreground)' }}>Show salary to applicants</label>
          </div>
        </SectionCard>

        <SectionCard title="Deadline & Options">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Application Deadline" id="applicationDeadline" error={undefined}>
              <input {...register('applicationDeadline')} id="applicationDeadline" type="date" className={inputClass} style={inputStyle} />
            </Field>
          </div>
          <div className="flex gap-6 mt-2">
            <div className="flex items-center gap-2">
              <input {...register('isFeatured')} type="checkbox" id="isFeatured" className="w-4 h-4 rounded accent-blue-600" />
              <label htmlFor="isFeatured" className="text-sm" style={{ color: 'var(--color-foreground)' }}>Featured listing</label>
            </div>
            <div className="flex items-center gap-2">
              <input {...register('isUrgent')} type="checkbox" id="isUrgent" className="w-4 h-4 rounded accent-blue-600" />
              <label htmlFor="isUrgent" className="text-sm" style={{ color: 'var(--color-foreground)' }}>Urgent hiring</label>
            </div>
          </div>
        </SectionCard>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleRunAudit}
            disabled={isAuditing}
            className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 transition-colors"
          >
            {isAuditing ? <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {isAuditing ? 'Auditing...' : 'AI Quality Audit'}
          </button>

          <button
            type="submit"
            id="create-job-submit"
            disabled={mutation.isPending || !company || !employer}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
            {mutation.isPending ? 'Posting…' : 'Post Job'}
          </button>
        </div>
      </form>
    </div>
  );
}
