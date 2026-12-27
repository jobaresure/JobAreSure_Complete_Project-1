import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, ShieldCheck, X, RefreshCw, Key, Award, AlertCircle } from 'lucide-react';
import { ResumeData, ATSResult } from '../../../types/resume';
import { resumeService } from '../../../services/resumeService';

interface ATSAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeData: ResumeData;
  targetJobTitle?: string;
}

export const ATSAuditModal: React.FC<ATSAuditModalProps> = ({
  isOpen,
  onClose,
  resumeData,
  targetJobTitle = '',
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [atsResult, setAtsResult] = useState<ATSResult | null>(null);

  const runAudit = async () => {
    setIsLoading(true);
    setError(null);
    setAtsResult(null);
    try {
      const res = await resumeService.auditATS(resumeData, targetJobTitle);
      if (res) {
        setAtsResult(res);
      } else {
        setError('Unable to parse ATS Audit result.');
      }
    } catch (err: any) {
      console.error('ATS Audit Error:', err);
      setError('ATS Audit service unavailable. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runAudit();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const score = atsResult?.score || 0;
  const grade = atsResult?.grade || 'C';

  const scoreColor =
    score >= 80 ? 'text-emerald-500 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' :
    score >= 60 ? 'text-blue-500 border-blue-500 bg-blue-50 dark:bg-blue-950/40' :
    'text-amber-500 border-amber-500 bg-amber-50 dark:bg-amber-950/40';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-3xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 gradient-primary text-white">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              <h3 className="font-bold text-base">ATS Compliance & Audit Studio</h3>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3 text-blue-600">
                <RefreshCw className="w-8 h-8 animate-spin" />
                <p className="text-sm font-semibold">Analyzing resume structure and ATS compliance…</p>
              </div>
            ) : error ? (
              <div className="p-6 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
                <p className="text-sm font-semibold text-red-800 dark:text-red-300">{error}</p>
                <button
                  onClick={runAudit}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white gradient-primary hover:opacity-90"
                >
                  Try Again
                </button>
              </div>
            ) : (
              atsResult && (
                <>
                  {/* Score Overview */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className={`p-6 rounded-2xl border-2 flex flex-col items-center justify-center text-center ${scoreColor}`}>
                      <span className="text-xs uppercase font-bold tracking-wider mb-1">ATS Score</span>
                      <span className="text-4xl font-extrabold">{score} / 100</span>
                      <span className="mt-2 px-3 py-0.5 rounded-full text-xs font-bold bg-white/80 dark:bg-black/30 border border-current">
                        Grade {grade}
                      </span>
                    </div>

                    <div className="sm:col-span-2 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100 mb-2">ATS Readiness Verdict</h4>
                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                          {score >= 80
                            ? 'Excellent ATS Optimization! Your resume is structured cleanly for automated parsing algorithms.'
                            : score >= 60
                            ? 'Good foundation, but adding quantifiable accomplishments and missing industry keywords will boost candidate ranking.'
                            : 'Your resume requires optimization. Complete all missing sections and add core technical skills.'}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                        <span>Sections Evaluated: 7/7</span>
                        <button onClick={runAudit} className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline">
                          <RefreshCw className="w-3.5 h-3.5" /> Re-audit
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths */}
                    <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths ({atsResult.strengths?.length || 0})
                      </h4>
                      <ul className="text-xs text-gray-700 dark:text-gray-300 space-y-2">
                        {atsResult.strengths?.map((str, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-500 font-bold">•</span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Improvements */}
                    <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600" /> Actionable Improvements ({atsResult.improvements?.length || 0})
                      </h4>
                      <ul className="text-xs text-gray-700 dark:text-gray-300 space-y-2">
                        {atsResult.improvements?.map((imp, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-500 font-bold">•</span>
                            <span>{imp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Missing Keywords */}
                  {atsResult.missing_keywords && atsResult.missing_keywords.length > 0 && (
                    <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-blue-800 dark:text-blue-400 flex items-center gap-1.5">
                        <Key className="w-4 h-4 text-blue-600" /> High Impact Missing Keywords
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {atsResult.missing_keywords.map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-sm"
                          >
                            + {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white gradient-primary shadow-md hover:opacity-90 transition-opacity"
            >
              Done & Apply Tips
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
