import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, CheckCircle2, Key, Award, RefreshCw, Send, FileText } from 'lucide-react';
import { resumeService } from '../../services/resumeService';
import { ResumeModel, TailorResult } from '../../types/resume';
import { toast } from 'react-hot-toast';

interface TailorResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobTitle: string;
  jobDescription: string;
  externalJobUrl?: string;
  onApplyWithResumeUrl: (url: string) => void;
}

export const TailorResumeModal: React.FC<TailorResumeModalProps> = ({
  isOpen,
  onClose,
  jobTitle,
  jobDescription,
  externalJobUrl,
  onApplyWithResumeUrl,
}) => {
  const [resumes, setResumes] = useState<ResumeModel[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tailorResult, setTailorResult] = useState<TailorResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      resumeService.getResumes().then((list) => {
        setResumes(list);
        if (list.length > 0) {
          setSelectedResumeId(list[0].id);
        }
      }).catch(console.error);
    }
  }, [isOpen]);

  const handleRunTailor = async () => {
    if (!selectedResumeId) {
      toast.error('Please select a resume first.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await resumeService.tailorResume(jobTitle, jobDescription, selectedResumeId);
      setTailorResult(res);
      toast.success('Resume tailored for this job!');
    } catch (err) {
      toast.error('Failed to tailor resume.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyNow = () => {
    const selected = resumes.find((r) => r.id === selectedResumeId);
    if (externalJobUrl && /^https?:\/\//i.test(externalJobUrl)) {
      if (selected && selected.resume_file) {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(selected.resume_file).catch(() => {});
        }
        toast.success('Resume link copied to clipboard! Opening employer website...');
      } else {
        toast.success('Opening employer application website...');
      }
      window.open(externalJobUrl, '_blank', 'noopener,noreferrer');
      onClose();
      return;
    }

    if (selected && selected.resume_file) {
      onApplyWithResumeUrl(selected.resume_file);
    } else {
      toast.success('Resume selected for application!');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 gradient-primary text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
              <h3 className="font-bold text-base">✨ Tailor Resume for {jobTitle}</h3>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {resumes.length === 0 ? (
              <div className="text-center py-8 space-y-3">
                <FileText className="w-10 h-10 text-gray-400 mx-auto" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">No saved resumes found.</p>
                <p className="text-xs text-gray-500">Go to Resume AI Studio in your dashboard to create or upload a resume.</p>
              </div>
            ) : (
              <>
                {/* Select Resume dropdown */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Select Saved Resume to Match & Tailor
                  </label>
                  <select
                    value={selectedResumeId || ''}
                    onChange={(e) => setSelectedResumeId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-medium text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} (ATS Score: {r.score})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleRunTailor}
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-md hover:opacity-90 flex items-center justify-center gap-2"
                >
                  {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-yellow-300" />}
                  {isLoading ? 'Analyzing Job Requirements…' : 'Run AI Job Tailoring'}
                </button>

                {/* Tailoring Insights */}
                {tailorResult && (
                  <div className="space-y-4 pt-2">
                    {/* Score Dial */}
                    <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-blue-700 dark:text-blue-300 font-bold uppercase tracking-wider">Job Match Score</p>
                        <p className="text-2xl font-extrabold text-blue-900 dark:text-blue-100">{tailorResult.match_score}% Match</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-600 text-white shadow-sm">
                        High Relevance
                      </span>
                    </div>

                    {/* Matched Skills */}
                    <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 space-y-2">
                      <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Matched Skills ({tailorResult.matched_skills?.length || 0})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {tailorResult.matched_skills?.map((s, idx) => (
                          <span key={idx} className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200">
                            ✓ {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Missing Keywords */}
                    {tailorResult.missing_keywords && tailorResult.missing_keywords.length > 0 && (
                      <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                        <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                          <Key className="w-4 h-4 text-amber-600" /> Keywords to Consider Adding
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {tailorResult.missing_keywords.map((kw, idx) => (
                            <span key={idx} className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-white dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200">
                              • {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tailored Summary Recommendation */}
                    {tailorResult.tailored_summary && (
                      <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 space-y-1.5">
                        <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300">Recommended Targeted Summary</h4>
                        <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed italic">
                          "{tailorResult.tailored_summary}"
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-gray-700 hover:bg-gray-100"
            >
              Close
            </button>

            {resumes.length > 0 && (
              <button
                onClick={handleApplyNow}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white gradient-primary shadow-md hover:opacity-90"
              >
                <Send className="w-3.5 h-3.5" />
                {externalJobUrl ? 'Apply on Company Website' : 'Apply with Selected Resume'}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
