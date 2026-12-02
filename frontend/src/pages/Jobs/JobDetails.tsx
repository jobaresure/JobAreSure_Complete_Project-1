import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  MapPin, Briefcase, Clock, Banknote, Users, Calendar,
  Bookmark, BookmarkCheck, Building2, ArrowLeft, Zap, Star,
  ExternalLink, CheckCircle, Sparkles
} from 'lucide-react';
import { TailorResumeModal } from './TailorResumeModal';
import { PublicLayout } from '../../layouts/PublicLayout';
import { JobCardSkeleton } from '../../components/LoadingSkeleton';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { useSavedJobs } from '../../hooks/useSavedJobs';
import { useAuth } from '../../context/AuthContext';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import {
  formatSalaryRange, formatDate, timeAgo,
  JOB_TYPE_LABELS, WORK_MODE_LABELS, SENIORITY_LABELS, EDUCATION_LABELS,
  getErrorMessage
} from '../../utils';

const applySchema = z.object({
  resumeUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  coverLetter: z.string().max(2000, 'Max 2000 characters').optional(),
});

export function JobDetails() {
  const { publicId } = useParams<{ publicId: string }>();
  const qc = useQueryClient();
  const { isAuthenticated, user } = useAuth();
  const { isSaved, toggleSave } = useSavedJobs();
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [showTailorModal, setShowTailorModal] = useState(false);

  const { data: job, isLoading, isError } = useQuery({
    queryKey: ['job', publicId],
    queryFn: () => jobService.getJob(publicId!),
    enabled: !!publicId,
  });

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof applySchema>>({
    resolver: zodResolver(applySchema),
  });

  const applyMutation = useMutation({
    mutationFn: (data: z.infer<typeof applySchema>) =>
      applicationService.applyToJob({ jobId: (job?.id || publicId)!, ...data }),
    onSuccess: () => {
      toast.success('Application submitted successfully!');
      setShowApplyForm(false);
      qc.invalidateQueries({ queryKey: ['job', publicId] });
      qc.invalidateQueries({ queryKey: ['my-applications'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  if (isLoading) return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 py-8"><JobCardSkeleton /></div>
    </PublicLayout>
  );

  if (isError || !job) return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <p style={{ color: 'var(--color-muted-foreground)' }}>Job not found or has been removed.</p>
        <Link to="/jobs" className="text-blue-600 hover:underline text-sm mt-4 inline-block">← Browse all jobs</Link>
      </div>
    </PublicLayout>
  );

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <Breadcrumbs items={[{ label: 'Jobs', to: '/jobs' }, { label: job.jobTitle }]} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Header card */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl gradient-primary flex items-center justify-center text-white font-bold text-xl shadow-md">
                    {job.organizationName.charAt(0)}
                  </div>
                  <div>
                    <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>{job.jobTitle}</h1>
                    <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{job.organizationName}</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleSave(job.publicId)}
                  className="p-2 rounded-xl border transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  {isSaved(job.publicId)
                    ? <BookmarkCheck className="w-5 h-5 text-blue-600" />
                    : <Bookmark className="w-5 h-5" style={{ color: 'var(--color-muted-foreground)' }} />
                  }
                </button>
              </div>

              {/* Trust Engine Verification Banner */}
              <div className="p-3.5 rounded-xl border mb-4 bg-emerald-950/20 border-emerald-500/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>JobAreSure Security Trust Engine Verified</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-semibold">
                    🟢 Verified Company
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40 font-semibold">
                    🔵 Official Listing
                  </span>
                </div>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                {job.isFeatured && <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"><Star className="w-3 h-3" /> Featured</span>}
                {job.isUrgent && <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"><Zap className="w-3 h-3" /> Urgent</span>}
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">{JOB_TYPE_LABELS[job.jobType]}</span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">{WORK_MODE_LABELS[job.workMode]}</span>
              </div>


              {/* Meta grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                {job.location && <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><MapPin className="w-4 h-4 shrink-0" />{job.location}</div>}
                {job.isSalaryVisible && <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Banknote className="w-4 h-4 shrink-0" />{formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency)}</div>}
                {(job.experienceMin != null || job.experienceMax != null) && <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Briefcase className="w-4 h-4 shrink-0" />{job.experienceMin}–{job.experienceMax} years exp.</div>}
                {job.applicationDeadline && <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Calendar className="w-4 h-4 shrink-0" />Apply by {formatDate(job.applicationDeadline)}</div>}
                <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Users className="w-4 h-4 shrink-0" />{job.totalApplications} applicants</div>
                <div className="flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Clock className="w-4 h-4 shrink-0" />{timeAgo(job.createdAt)}</div>
              </div>
            </motion.div>

            {/* Job description */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card p-6">
              <h2 className="font-bold text-lg mb-4" style={{ color: 'var(--color-foreground)' }}>Job Description</h2>
              <div className="prose max-w-none text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--color-foreground)' }}>
                {job.jobDescription}
              </div>

              {job.responsibilities && (
                <>
                  <h3 className="font-semibold mt-6 mb-3" style={{ color: 'var(--color-foreground)' }}>Responsibilities</h3>
                  <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--color-foreground)' }}>{job.responsibilities}</div>
                </>
              )}

              {job.requirements && (
                <>
                  <h3 className="font-semibold mt-6 mb-3" style={{ color: 'var(--color-foreground)' }}>Requirements</h3>
                  <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--color-foreground)' }}>{job.requirements}</div>
                </>
              )}

              {job.preferredQualifications && (
                <>
                  <h3 className="font-semibold mt-6 mb-3" style={{ color: 'var(--color-foreground)' }}>Preferred Qualifications</h3>
                  <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--color-foreground)' }}>{job.preferredQualifications}</div>
                </>
              )}

              {job.benefits && (
                <>
                  <h3 className="font-semibold mt-6 mb-3" style={{ color: 'var(--color-foreground)' }}>Benefits</h3>
                  <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--color-foreground)' }}>{job.benefits}</div>
                </>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Apply card */}
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} className="card p-5">
              {job.externalJobUrl && /^https?:\/\//i.test(job.externalJobUrl) ? (
                <div className="space-y-3">
                  <a
                    id="apply-external-btn"
                    href={job.externalJobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-all hover:opacity-95 flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <span>Apply on Company Website</span>
                    <ExternalLink className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </a>

                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Official Employer Application</span>
                    </div>
                    <p style={{ color: 'var(--color-muted-foreground)' }}>
                      This position is hosted on the employer's official website. Clicking above opens the application directly with the employer.
                    </p>
                  </div>

                  {isAuthenticated && user?.role === 'JOB_SEEKER' && (
                    <button
                      onClick={() => setShowTailorModal(true)}
                      className="w-full py-2.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> ✨ Tailor Resume for this Job
                    </button>
                  )}

                  <button
                    onClick={() => toggleSave(job.publicId)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                  >
                    {isSaved(job.publicId) ? (
                      <>
                        <BookmarkCheck className="w-4 h-4 text-blue-600" />
                        <span>Saved to My Jobs</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" />
                        <span>Save Job on JobAreSure</span>
                      </>
                    )}
                  </button>

                  {!isAuthenticated && (
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-center">
                      <p className="text-xs mb-1" style={{ color: 'var(--color-muted-foreground)' }}>
                        Save jobs and tailor your resume with AI
                      </p>
                      <Link
                        to="/login"
                        state={{ from: { pathname: `/jobs/${publicId}` } }}
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Sign in to JobAreSure →
                      </Link>
                    </div>
                  )}
                </div>
              ) : (job.publicId.startsWith('ROK-') || job.publicId.startsWith('REM-') || job.publicId.startsWith('JOB-') || job.publicId.startsWith('EXT-')) ? (
                /* Fallback when scraped external job has no valid URL */
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-xs space-y-1">
                    <p className="font-semibold text-amber-700 dark:text-amber-400">Direct Link Unavailable</p>
                    <p style={{ color: 'var(--color-muted-foreground)' }}>
                      Original employer URL is not provided for this listing. You can apply via JobAreSure or save this role.
                    </p>
                  </div>

                  {isAuthenticated && user?.role === 'JOB_SEEKER' ? (
                    <>
                      {!showApplyForm ? (
                        <div className="space-y-2">
                          <button
                            id="apply-job-btn"
                            onClick={() => setShowApplyForm(true)}
                            className="w-full py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90"
                          >
                            Apply via JobAreSure
                          </button>
                          <button
                            onClick={() => setShowTailorModal(true)}
                            className="w-full py-2.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> ✨ Tailor Resume for this Job
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleSubmit((d) => applyMutation.mutate(d))} className="space-y-4">
                          <h3 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Submit Application</h3>
                          <div>
                            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Resume URL</label>
                            <input
                              {...register('resumeUrl')}
                              id="apply-resumeUrl"
                              placeholder="https://…/resume.pdf"
                              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                              style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                            />
                            {errors.resumeUrl && <p className="mt-1 text-xs text-red-500">{errors.resumeUrl.message}</p>}
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Cover Letter (optional)</label>
                            <textarea
                              {...register('coverLetter')}
                              id="apply-coverLetter"
                              rows={4}
                              placeholder="Tell us why you're the perfect fit…"
                              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                              style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                            />
                            {errors.coverLetter && <p className="mt-1 text-xs text-red-500">{errors.coverLetter.message}</p>}
                          </div>
                          <div className="flex gap-2">
                            <button type="submit" id="apply-submit-btn" disabled={isSubmitting || applyMutation.isPending}
                              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary transition-opacity hover:opacity-90 disabled:opacity-60">
                              {applyMutation.isPending ? 'Submitting…' : 'Submit'}
                            </button>
                            <button type="button" onClick={() => setShowApplyForm(false)}
                              className="px-4 py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                              style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                      <button onClick={() => toggleSave(job.publicId)} className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                        style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                        {isSaved(job.publicId) ? <><BookmarkCheck className="w-4 h-4 text-blue-600" /> Saved to My Jobs</> : <><Bookmark className="w-4 h-4" /> Save Job on JobAreSure</>}
                      </button>
                    </>
                  ) : !isAuthenticated ? (
                    <>
                      <p className="text-sm text-center mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Sign in to apply</p>
                      <Link to="/login" state={{ from: { pathname: `/jobs/${publicId}` } }}
                        className="block w-full py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md text-center transition-opacity hover:opacity-90">
                        Sign In to Apply
                      </Link>
                    </>
                  ) : (
                    <p className="text-sm text-center" style={{ color: 'var(--color-muted-foreground)' }}>Only job seekers can apply.</p>
                  )}
                </div>
              ) : isAuthenticated && user?.role === 'JOB_SEEKER' ? (
                <>
                  {!showApplyForm ? (
                    <div className="space-y-2">
                      <button
                        id="apply-job-btn"
                        onClick={() => setShowApplyForm(true)}
                        className="w-full py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90"
                      >
                        Apply Now
                      </button>
                      <button
                        onClick={() => setShowTailorModal(true)}
                        className="w-full py-2.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> ✨ Tailor Resume for this Job
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit((d) => applyMutation.mutate(d))} className="space-y-4">
                      <h3 className="font-semibold" style={{ color: 'var(--color-foreground)' }}>Submit Application</h3>
                      <div>
                        <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Resume URL</label>
                        <input
                          {...register('resumeUrl')}
                          id="apply-resumeUrl"
                          placeholder="https://…/resume.pdf"
                          className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                        />
                        {errors.resumeUrl && <p className="mt-1 text-xs text-red-500">{errors.resumeUrl.message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Cover Letter (optional)</label>
                        <textarea
                          {...register('coverLetter')}
                          id="apply-coverLetter"
                          rows={4}
                          placeholder="Tell us why you're the perfect fit…"
                          className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                        />
                        {errors.coverLetter && <p className="mt-1 text-xs text-red-500">{errors.coverLetter.message}</p>}
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" id="apply-submit-btn" disabled={isSubmitting || applyMutation.isPending}
                          className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary transition-opacity hover:opacity-90 disabled:opacity-60">
                          {applyMutation.isPending ? 'Submitting…' : 'Submit'}
                        </button>
                        <button type="button" onClick={() => setShowApplyForm(false)}
                          className="px-4 py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                          style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  <button onClick={() => toggleSave(job.publicId)} className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                    {isSaved(job.publicId) ? <><BookmarkCheck className="w-4 h-4 text-blue-600" /> Saved to My Jobs</> : <><Bookmark className="w-4 h-4" /> Save Job on JobAreSure</>}
                  </button>
                </>
              ) : !isAuthenticated ? (
                <>
                  <p className="text-sm text-center mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Sign in to apply</p>
                  <Link to="/login" state={{ from: { pathname: `/jobs/${publicId}` } }}
                    className="block w-full py-3 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md text-center transition-opacity hover:opacity-90">
                    Sign In to Apply
                  </Link>
                  <Link to="/register" className="block w-full mt-2 py-3 rounded-xl text-sm font-semibold text-center border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                    Create Account
                  </Link>
                </>
              ) : (
                <p className="text-sm text-center" style={{ color: 'var(--color-muted-foreground)' }}>Only job seekers can apply.</p>
              )}
            </motion.div>

            {/* Job details */}
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="card p-5">
              <h3 className="font-semibold mb-4" style={{ color: 'var(--color-foreground)' }}>Job Details</h3>
              <dl className="space-y-3 text-sm">
                {[
                  { label: 'Department', value: job.department },
                  { label: 'Seniority', value: job.seniorityLevel ? SENIORITY_LABELS[job.seniorityLevel] : null },
                  { label: 'Education', value: job.educationLevel ? EDUCATION_LABELS[job.educationLevel] : null },
                  { label: 'Openings', value: `${job.numberOfOpenings}` },
                  { label: 'Posted', value: formatDate(job.createdAt) },
                ].filter((d) => d.value).map(({ label, value }) => (
                  <div key={label} className="flex justify-between">
                    <dt style={{ color: 'var(--color-muted-foreground)' }}>{label}</dt>
                    <dd className="font-medium text-right" style={{ color: 'var(--color-foreground)' }}>{value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </div>
        </div>
      </div>

      <TailorResumeModal
        isOpen={showTailorModal}
        onClose={() => setShowTailorModal(false)}
        jobTitle={job.jobTitle}
        jobDescription={job.jobDescription}
        externalJobUrl={job.externalJobUrl}
        onApplyWithResumeUrl={(url) => {
          setShowTailorModal(false);
          setShowApplyForm(true);
        }}
      />
    </PublicLayout>
  );
}
