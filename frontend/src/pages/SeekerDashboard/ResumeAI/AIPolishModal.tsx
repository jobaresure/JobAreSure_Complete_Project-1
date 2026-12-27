import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Check, RefreshCw, AlertCircle, ArrowRight } from 'lucide-react';
import { resumeService } from '../../../services/resumeService';
import { toast } from 'react-hot-toast';

interface AIPolishModalProps {
  isOpen: boolean;
  onClose: () => void;
  section: string;
  initialContent: string;
  targetJobTitle?: string;
  onApplyPolished: (polishedText: string) => void;
}

export const AIPolishModal: React.FC<AIPolishModalProps> = ({
  isOpen,
  onClose,
  section,
  initialContent,
  targetJobTitle = '',
  onApplyPolished,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [polishedResult, setPolishedResult] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPolishedResult(null);
      setError(null);
      setIsLoading(false);
    } else {
      setPolishedResult(null);
      setError(null);
    }
  }, [isOpen, section, initialContent]);

  const handleRunPolish = async () => {
    if (!initialContent || !initialContent.trim()) {
      toast.error('Please enter content to polish first.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await resumeService.polishSection(section, initialContent, targetJobTitle);
      if (res && res.polished) {
        setPolishedResult(res.polished);
      } else {
        setError("AI Polish couldn't produce an updated response. Your original text is unchanged.");
      }
    } catch (err: any) {
      console.error('AI Polish Error:', err);
      setError("AI Polish couldn't complete. Your existing resume is safe.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (polishedResult) {
      onApplyPolished(polishedResult);
      toast.success('Section polished successfully!');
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
              <h3 className="font-bold text-base">AI Polish — Refine {section.toUpperCase()}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* Context Notice */}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              AI will rewrite your content using strong action verbs, quantifiable achievements, and ATS-optimized phrasing.
            </p>

            {/* Error Banner */}
            {error && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-red-800 dark:text-red-300">{error}</p>
                  <button
                    onClick={handleRunPolish}
                    className="mt-2 text-xs font-medium text-red-700 dark:text-red-400 underline hover:text-red-900"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}

            {/* Comparison Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Original Content */}
              <div className="flex flex-col space-y-2">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Original Text</label>
                <div className="flex-1 p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-300 min-h-[140px] whitespace-pre-wrap leading-relaxed">
                  {initialContent || <span className="italic text-gray-400">No content entered</span>}
                </div>
              </div>

              {/* Polished Result */}
              <div className="flex flex-col space-y-2">
                <label className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> AI Polished Suggestion
                </label>
                <div className="flex-1 p-3.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/30 text-xs text-gray-900 dark:text-gray-100 min-h-[140px] whitespace-pre-wrap leading-relaxed">
                  {isLoading ? (
                    <div className="h-full flex flex-col items-center justify-center space-y-2 py-8 text-blue-600">
                      <RefreshCw className="w-6 h-6 animate-spin" />
                      <span className="text-xs font-medium">Polishing content with AI…</span>
                    </div>
                  ) : polishedResult ? (
                    polishedResult
                  ) : (
                    <span className="italic text-gray-400">Click "Run AI Polish" to see suggestion</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRunPolish}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                {polishedResult ? 'Re-Polish' : 'Run AI Polish'}
              </button>

              {polishedResult && (
                <button
                  onClick={handleApply}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white gradient-primary shadow-md hover:opacity-90 transition-opacity"
                >
                  <Check className="w-4 h-4" /> Apply Polish
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
