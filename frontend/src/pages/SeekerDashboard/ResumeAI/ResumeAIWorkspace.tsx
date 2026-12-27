import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Download, Sparkles, ShieldCheck, Eye, Edit2, FileText, FileCode } from 'lucide-react';
import { resumeService } from '../../../services/resumeService';
import { ResumeModel, ResumeData, normalizeResumeData } from '../../../types/resume';
import { ResumeDashboard } from './ResumeDashboard';
import { ResumeEditor } from './ResumeEditor';
import { A4Preview } from './A4Preview';
import { AIPolishModal } from './AIPolishModal';
import { ATSAuditModal } from './ATSAuditModal';
import { ResumeUploadModal } from './ResumeUploadModal';
import { ResumeBuddyCreationModal } from './ResumeBuddyCreationModal';
import { toast } from 'react-hot-toast';

export function ResumeAIWorkspace() {
  const [resumes, setResumes] = useState<ResumeModel[]>([]);
  const [activeResume, setActiveResume] = useState<ResumeModel | null>(null);
  const [activeResumeData, setActiveResumeData] = useState<ResumeData>(normalizeResumeData(null));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');

  // Modals
  const [isPolishOpen, setIsPolishOpen] = useState(false);
  const [polishSection, setPolishSection] = useState('summary');
  const [polishContent, setPolishContent] = useState('');

  const [isATSOpen, setIsATSOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isCreationModalOpen, setIsCreationModalOpen] = useState(false);

  // Load User Resumes
  const loadResumes = async () => {
    setIsLoading(true);
    try {
      const data = await resumeService.getResumes();
      setResumes(data);
    } catch (err) {
      console.error('Failed to load resumes:', err);
      toast.error('Failed to load saved resumes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleSelectResume = (resume: ResumeModel) => {
    setActiveResume(resume);
    setActiveResumeData(normalizeResumeData(resume.resume_data));
  };

  const handleCreateNew = () => {
    setIsCreationModalOpen(true);
  };

  const handleCreationComplete = async (title: string, resumeData: ResumeData) => {
    try {
      const selectedTemplate = resumeData.template || 'modern_ats';
      const newResume = await resumeService.createResume(title, selectedTemplate, {
        ...resumeData,
        template: selectedTemplate,
      });
      setResumes([newResume, ...resumes]);
      handleSelectResume(newResume);
      toast.success('Resume workspace ready!');
    } catch (err) {
      toast.error('Failed to save created resume.');
    }
  };

  const handleSaveActive = async () => {
    if (!activeResume) return;
    setIsSaving(true);
    try {
      const updated = await resumeService.updateResume(
        activeResume.id,
        activeResume.title,
        activeResumeData.template || activeResume.template,
        activeResumeData
      );
      setActiveResume(updated);
      setResumes(resumes.map((r) => (r.id === updated.id ? updated : r)));
      toast.success('Resume saved successfully!');
    } catch (err) {
      toast.error('Failed to save resume.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      const dup = await resumeService.duplicateResume(id);
      setResumes([dup, ...resumes]);
      toast.success('Resume duplicated!');
    } catch (err) {
      toast.error('Failed to duplicate resume.');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this resume?')) {
      try {
        await resumeService.deleteResume(id);
        setResumes(resumes.filter((r) => r.id !== id));
        if (activeResume?.id === id) {
          setActiveResume(null);
          setActiveResumeData(normalizeResumeData(null));
        }
        toast.success('Resume deleted.');
      } catch (err) {
        toast.error('Failed to delete resume.');
      }
    }
  };

  const handleDownloadPDF = async (id: number, title: string) => {
    try {
      toast.loading('Generating PDF...', { id: 'pdf' });
      const isEditingThis = activeResume?.id === id;
      const candidateName = (isEditingThis ? activeResumeData : resumes.find((r) => r.id === id)?.resume_data)
        ?.personal_details?.name?.trim();
      const safeName = (candidateName || title || 'resume').replace(/[^A-Za-z0-9_-]+/g, '_');
      await resumeService.downloadPDF(
        id,
        `${safeName}.pdf`,
        isEditingThis ? activeResumeData : undefined,
        isEditingThis ? activeResumeData.template : undefined
      );
      toast.success('PDF downloaded!', { id: 'pdf' });
    } catch (err) {
      toast.error('Failed to download PDF.', { id: 'pdf' });
    }
  };

  const handleDownloadDOCX = async (id?: number, title?: string) => {
    try {
      toast.loading('Creating DOCX...', { id: 'docx' });
      const isEditingThis = id !== undefined && activeResume?.id === id;
      const dataToExport = isEditingThis ? activeResumeData : (!id ? activeResumeData : undefined);
      const candidateName = dataToExport?.personal_details?.name?.trim();
      const safeName = (candidateName || title || 'resume').replace(/[^A-Za-z0-9_-]+/g, '_');
      await resumeService.downloadDOCX(id, dataToExport, `${safeName}.docx`);
      toast.success('DOCX downloaded!', { id: 'docx' });
    } catch (err) {
      toast.error('Failed to download DOCX.', { id: 'docx' });
    }
  };

  const handleExtractedSave = async (title: string, data: ResumeData) => {
    try {
      const selectedTemplate = data.template || 'modern_ats';
      const created = await resumeService.createResume(title, selectedTemplate, {
        ...data,
        template: selectedTemplate,
      });
      setResumes([created, ...resumes]);
      handleSelectResume(created);
      toast.success('Extracted resume saved!');
    } catch (err) {
      toast.error('Failed to save extracted resume.');
    }
  };

  const handleOpenPolish = (section: string, content: string) => {
    setPolishSection(section);
    setPolishContent(content);
    setIsPolishOpen(true);
  };

  const handleApplyPolishedText = (polishedText: string) => {
    if (polishSection === 'summary') {
      setActiveResumeData({ ...activeResumeData, summary: polishedText });
    } else if (polishSection === 'experience') {
      setActiveResumeData({
        ...activeResumeData,
        experience: activeResumeData.experience?.map((e, idx) => (idx === 0 ? { ...e, description: polishedText } : e)),
      });
    } else if (polishSection === 'project') {
      setActiveResumeData({
        ...activeResumeData,
        projects: activeResumeData.projects?.map((p, idx) => (idx === 0 ? { ...p, description: polishedText } : p)),
      });
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Top Header Controls when inside active editor workspace */}
      {activeResume ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActiveResume(null);
                setActiveResumeData(normalizeResumeData(null));
              }}
              className="p-2 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Resumes Dashboard
            </button>
            <input
              type="text"
              value={activeResume.title}
              onChange={(e) => setActiveResume({ ...activeResume, title: e.target.value })}
              className="text-sm font-bold text-gray-900 dark:text-gray-100 bg-transparent border-b border-dashed border-gray-300 dark:border-gray-700 outline-none focus:border-blue-500"
            />
          </div>

          {/* Desktop & Mobile Toolbar */}
          <div className="flex items-center gap-2">
            {/* Mobile Tab Switcher */}
            <div className="flex lg:hidden rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
              <button
                onClick={() => setMobileTab('editor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  mobileTab === 'editor' ? 'bg-white dark:bg-gray-900 text-blue-600 shadow-sm' : 'text-gray-600'
                }`}
              >
                Editor
              </button>
              <button
                onClick={() => setMobileTab('preview')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  mobileTab === 'preview' ? 'bg-white dark:bg-gray-900 text-blue-600 shadow-sm' : 'text-gray-600'
                }`}
              >
                A4 Preview
              </button>
            </div>

            <button
              onClick={() => setIsATSOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> ATS Audit
            </button>

            <button
              onClick={handleSaveActive}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white gradient-primary shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {isSaving ? 'Saving…' : 'Save'}
            </button>

            <button
              onClick={() => handleDownloadPDF(activeResume.id, activeResume.title)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Download className="w-4 h-4 text-red-500" /> PDF
            </button>

            <button
              onClick={() => handleDownloadDOCX(activeResume.id, activeResume.title)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-blue-600 dark:text-blue-400"
            >
              <FileCode className="w-4 h-4" /> DOCX
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Workspace Body */}
      {!activeResume ? (
        <ResumeDashboard
          resumes={resumes}
          onSelectResume={handleSelectResume}
          onCreateNew={handleCreateNew}
          onOpenUpload={() => setIsUploadOpen(true)}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onDownloadPDF={handleDownloadPDF}
        />
      ) : (
        /* Workspace Editor + Live A4 Preview Grid */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[750px]">
          {/* Left / Top: Editor */}
          <div className={`lg:col-span-6 xl:col-span-6 ${mobileTab === 'preview' ? 'hidden lg:block' : 'block'}`}>
            <ResumeEditor
              resumeData={activeResumeData}
              onChange={setActiveResumeData}
              onOpenPolish={handleOpenPolish}
              onOpenATS={() => setIsATSOpen(true)}
            />
          </div>

          {/* Right / Bottom: Live A4 Preview */}
          <div className={`lg:col-span-6 xl:col-span-6 ${mobileTab === 'editor' ? 'hidden lg:block' : 'block'}`}>
            <div className="bg-gray-100 dark:bg-gray-950 p-4 sm:p-6 rounded-2xl border border-gray-200 dark:border-gray-800 h-full overflow-y-auto max-h-[850px] shadow-inner flex justify-center items-start">
              <A4Preview resumeData={activeResumeData} template={activeResumeData.template} />
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ResumeBuddyCreationModal
        isOpen={isCreationModalOpen}
        onClose={() => setIsCreationModalOpen(false)}
        onComplete={handleCreationComplete}
      />

      <AIPolishModal
        isOpen={isPolishOpen}
        onClose={() => setIsPolishOpen(false)}
        section={polishSection}
        initialContent={polishContent}
        targetJobTitle={activeResumeData.personal_details?.job_title}
        onApplyPolished={handleApplyPolishedText}
      />

      <ATSAuditModal
        isOpen={isATSOpen}
        onClose={() => setIsATSOpen(false)}
        resumeData={activeResumeData}
        targetJobTitle={activeResumeData.personal_details?.job_title}
      />

      <ResumeUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onExtractedSave={handleExtractedSave}
      />
    </div>
  );
}
