import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { resumeService } from '../../../services/resumeService';
import { ResumeData } from '../../../types/resume';
import { toast } from 'react-hot-toast';

interface ResumeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExtractedSave: (title: string, data: ResumeData) => void;
}

export const ResumeUploadModal: React.FC<ResumeUploadModalProps> = ({
  isOpen,
  onClose,
  onExtractedSave,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ResumeData | null>(null);
  const [resumeTitle, setResumeTitle] = useState('Uploaded Resume');

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setIsLoading(false);
      setError(null);
      setExtractedData(null);
      setResumeTitle('Uploaded Resume');
    }
  }, [isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const ext = selected.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx', 'doc'].includes(ext || '')) {
        toast.error('Only PDF and DOCX files are supported.');
        return;
      }
      setFile(selected);
      setExtractedData(null);
      setResumeTitle(selected.name.replace(/\.[^/.]+$/, ''));
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await resumeService.uploadAndExtract(file);
      if (res && res.extracted_data) {
        setExtractedData(res.extracted_data);
        toast.success('Resume parsed successfully!');
      } else {
        setError('Failed to parse text from file. Please check file formatting.');
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      setError('Upload failed. Please upload a valid PDF or DOCX file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmSave = () => {
    if (extractedData) {
      onExtractedSave(resumeTitle, extractedData);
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
          className="w-full max-w-xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 gradient-primary text-white">
            <div className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              <h3 className="font-bold text-base">Upload Existing Resume</h3>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {!extractedData ? (
              <>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Upload your existing resume in PDF or DOCX format. Our AI parser will automatically extract contact info, education, skills, and work experience.
                </p>

                {/* Upload Zone */}
                <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-blue-500 transition-colors bg-gray-50/50 dark:bg-gray-800/50">
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <FileText className="w-10 h-10 text-blue-500 mb-3" />
                  {file ? (
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{file.name}</p>
                      <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        Click or drag & drop resume file here
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Supports PDF, DOCX (Max 10MB)</p>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}
              </>
            ) : (
              /* Review Extracted Summary */
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Resume Parsed Successfully</h4>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      We extracted details for {extractedData.personal_details?.name || 'User'}. Review and confirm to import.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Resume Name</label>
                    <input
                      type="text"
                      value={resumeTitle}
                      onChange={(e) => setResumeTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 text-xs space-y-2">
                    <p><span className="font-bold">Name:</span> {extractedData.personal_details?.name}</p>
                    <p><span className="font-bold">Email:</span> {extractedData.personal_details?.email || 'N/A'}</p>
                    <p><span className="font-bold">Phone:</span> {extractedData.personal_details?.phone || 'N/A'}</p>
                    <p><span className="font-bold">Skills Extracted:</span> {extractedData.skills?.join(', ') || 'N/A'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Cancel
            </button>

            {!extractedData ? (
              <button
                onClick={handleUpload}
                disabled={!file || isLoading}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white gradient-primary shadow-md hover:opacity-90 disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {isLoading ? 'Extracting Text…' : 'Upload & Parse'}
              </button>
            ) : (
              <button
                onClick={handleConfirmSave}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white gradient-primary shadow-md hover:opacity-90"
              >
                Save Extracted Resume
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
