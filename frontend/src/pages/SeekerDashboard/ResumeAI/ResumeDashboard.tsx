import React, { useState } from 'react';
import { Plus, Upload, FileText, Download, Copy, Trash2, Edit3, Sparkles, CheckCircle2 } from 'lucide-react';
import { ResumeModel } from '../../../types/resume';

interface ResumeDashboardProps {
  resumes: ResumeModel[];
  onSelectResume: (resume: ResumeModel) => void;
  onCreateNew: () => void;
  onOpenUpload: () => void;
  onDuplicate: (id: number) => void;
  onDelete: (id: number) => void;
  onDownloadPDF: (id: number, title: string) => void;
}

export const ResumeDashboard: React.FC<ResumeDashboardProps> = ({
  resumes,
  onSelectResume,
  onCreateNew,
  onOpenUpload,
  onDuplicate,
  onDelete,
  onDownloadPDF,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl gradient-primary text-white shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" />
            <h1 className="text-xl font-extrabold tracking-tight">AI Resume Studio</h1>
          </div>
          <p className="text-xs text-blue-100 max-w-xl leading-relaxed">
            Build an ATS-ready resume with AI, track score optimizations, and tailor your application for top dream companies.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenUpload}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/20 transition-colors"
          >
            <Upload className="w-4 h-4" /> Upload Resume
          </button>
          <button
            onClick={onCreateNew}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-white text-blue-700 shadow-md hover:bg-blue-50 transition-colors"
          >
            <Plus className="w-4 h-4" /> New Resume
          </button>
        </div>
      </div>

      {/* Resumes Grid / List */}
      <div>
        <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-4">Saved Resumes ({resumes.length})</h2>

        {resumes.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl gradient-primary flex items-center justify-center text-white shadow-lg">
              <FileText className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-bold text-base text-gray-900 dark:text-gray-100">Create your first AI-powered resume</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Build an ATS-friendly resume in minutes or upload an existing file to start polishing with AI.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={onCreateNew}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-md hover:opacity-90"
              >
                Create Resume
              </button>
              <button
                onClick={onOpenUpload}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Upload File
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.map((r) => {
              const score = r.score || 0;
              const scoreBadge =
                score >= 80 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' :
                score >= 60 ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300' :
                'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';

              return (
                <div
                  key={r.id}
                  className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 line-clamp-1">{r.title}</h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${scoreBadge}`}>
                        ATS {score}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Target Role: {r.resume_data?.personal_details?.job_title || 'General Resume'}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Updated: {r.updated_at ? new Date(r.updated_at).toLocaleDateString() : 'Recently'}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                    <button
                      onClick={() => onSelectResume(r)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-sm hover:opacity-90"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Open Workspace
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onDownloadPDF(r.id, r.title)}
                        title="Download PDF"
                        className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDuplicate(r.id)}
                        title="Duplicate Resume"
                        className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(r.id)}
                        title="Delete Resume"
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
