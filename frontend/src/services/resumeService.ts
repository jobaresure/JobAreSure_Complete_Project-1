import axiosInstance from '../api/axiosInstance';
import {
  ResumeModel,
  ResumeData,
  ATSResult,
  TailorResult,
  TranscriptionResult,
  ExtractionResult,
  normalizeResumeData,
} from '../types/resume';

const TRANSCRIBE_TIMEOUT_MS = Number(import.meta.env.VITE_TRANSCRIBE_TIMEOUT_MS) || 330000;

export const resumeService = {
  // Get all user resumes
  getResumes: async (): Promise<ResumeModel[]> => {
    const res = await axiosInstance.get('/resume');
    const list = Array.isArray(res.data) ? res.data : res.data.data || [];
    return list.map((item: any) => ({
      ...item,
      resume_data: normalizeResumeData(item.resume_data),
    }));
  },

  // Get single resume by ID
  getResumeById: async (id: number): Promise<ResumeModel> => {
    const res = await axiosInstance.get(`/resume/${id}`);
    const data = res.data.data || res.data;
    return {
      ...data,
      resume_data: normalizeResumeData(data.resume_data),
    };
  },

  // Create new resume
  createResume: async (title: string, template: string, resumeData: ResumeData): Promise<ResumeModel> => {
    const normalized = normalizeResumeData(resumeData);
    const res = await axiosInstance.post('/resume', {
      title,
      template,
      resume_data: normalized,
    });
    const data = res.data.data || res.data;
    return {
      ...data,
      resume_data: normalizeResumeData(data.resume_data),
    };
  },

  // Update existing resume
  updateResume: async (id: number, title: string, template: string, resumeData: ResumeData): Promise<ResumeModel> => {
    const normalized = normalizeResumeData(resumeData);
    const res = await axiosInstance.put(`/resume/${id}`, {
      title,
      template,
      resume_data: normalized,
    });
    const data = res.data.data || res.data;
    return {
      ...data,
      resume_data: normalizeResumeData(data.resume_data),
    };
  },

  // Delete resume
  deleteResume: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/resume/${id}`);
  },

  // Duplicate resume
  duplicateResume: async (id: number): Promise<ResumeModel> => {
    const res = await axiosInstance.post(`/resume/${id}/duplicate`);
    const data = res.data.data || res.data;
    return {
      ...data,
      resume_data: normalizeResumeData(data.resume_data),
    };
  },

  // AI Generate initial profile summary / content
  generateSummary: async (targetJobTitle: string, skills: string[]): Promise<{ summary: string }> => {
    const res = await axiosInstance.post('/resume/generate', {
      target_job_title: targetJobTitle,
      skills,
    });
    return res.data.data || res.data;
  },

  // AI Polish section
  polishSection: async (section: string, content: string, targetJobTitle?: string): Promise<{ original: string; polished: string }> => {
    const res = await axiosInstance.post('/resume/polish', {
      section,
      content,
      target_job_title: targetJobTitle || '',
    });
    return res.data.data || res.data;
  },

  // ATS Audit Analysis
  auditATS: async (resumeData: ResumeData, targetJobTitle?: string): Promise<ATSResult> => {
    const normalized = normalizeResumeData(resumeData);
    const res = await axiosInstance.post('/resume/ats', {
      resume_data: normalized,
      target_job_title: targetJobTitle || '',
    });
    return res.data.data || res.data;
  },

  // Tailor Resume for Job
  tailorResume: async (jobTitle: string, jobDescription: string, resumeId?: number, resumeData?: ResumeData): Promise<TailorResult> => {
    const res = await axiosInstance.post('/resume/tailor', {
      resume_id: resumeId,
      resume_data: resumeData ? normalizeResumeData(resumeData) : undefined,
      job_title: jobTitle,
      job_description: jobDescription,
    });
    return res.data.data || res.data;
  },

  // Upload file & extract content
  uploadAndExtract: async (file: File): Promise<{ filename: string; extracted_data: ResumeData }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axiosInstance.post('/resume/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    const data = res.data.data || res.data;
    return {
      filename: data.filename,
      extracted_data: normalizeResumeData(data.extracted_data),
    };
  },

  // Download PDF (prefers latest live resumeData so unsaved edits are always exported)
  downloadPDF: async (
    resumeId?: number,
    filename?: string,
    resumeData?: ResumeData,
    template?: string
  ): Promise<void> => {
    let res;
    if (resumeData) {
      const normalized = normalizeResumeData(resumeData);
      res = await axiosInstance.post(
        '/resume/pdf',
        {
          resumeData: normalized,
          template: template || normalized.template || 'modern_ats',
        },
        { responseType: 'blob' }
      );
    } else if (resumeId) {
      res = await axiosInstance.post(`/resume/${resumeId}/pdf`, {}, {
        responseType: 'blob',
      });
    } else {
      throw new Error('No resume ID or resume data provided for PDF export.');
    }
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `resume_${resumeId || 'download'}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  // Speech-to-Text Audio Transcription via Multilingual Whisper (extended timeout for 5-10 min audio)
  transcribeAudio: async (file: File): Promise<TranscriptionResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axiosInstance.post('/resume/transcribe', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: TRANSCRIBE_TIMEOUT_MS,
    });
    const data = res.data.data || res.data;
    return {
      success: true,
      transcript: data.transcript || data.english_transcript || '',
      original_transcript: data.original_transcript || data.transcript || '',
      english_transcript: data.english_transcript || data.transcript || '',
      detected_language: data.detected_language || 'en',
      language_name: data.language_name || 'English',
      language_probability: data.language_probability ?? 1.0,
      is_translated: data.is_translated ?? false,
      duration: data.duration ?? 0,
      filename: data.filename || file.name,
    };
  },

  // Extract structured ResumeData from free-form text or transcript
  extractFromText: async (text: string, targetRole?: string): Promise<ExtractionResult> => {
    const res = await axiosInstance.post('/resume/extract', {
      text,
      targetRole: targetRole || '',
    });
    const data = res.data.data || res.data;
    const rawResumeData = data.resumeData || data;
    return {
      resumeData: normalizeResumeData(rawResumeData),
      missing_fields: rawResumeData.missing_fields || [],
      clarification_questions: rawResumeData.clarification_questions || [],
    };
  },

  // AI Generate & Enhance Resume Data
  generateEnhancedResume: async (resumeData: ResumeData, targetRole?: string, template?: string): Promise<ResumeData> => {
    const res = await axiosInstance.post('/resume/generate', {
      resumeData,
      targetRole: targetRole || '',
      template: template || 'modern_ats',
    });
    const data = res.data.data || res.data;
    const rawData = data.resumeData || data;
    return normalizeResumeData(rawData);
  },

  // Download DOCX (prefers latest live resumeData so unsaved edits are always exported)
  downloadDOCX: async (resumeId?: number, resumeData?: ResumeData, filename?: string): Promise<void> => {
    let res;
    if (resumeData) {
      const normalized = normalizeResumeData(resumeData);
      res = await axiosInstance.post('/resume/docx', { resumeData: normalized }, { responseType: 'blob' });
    } else if (resumeId) {
      res = await axiosInstance.post(`/resume/${resumeId}/docx`, {}, { responseType: 'blob' });
    } else {
      throw new Error('No resume ID or resume data provided for DOCX export.');
    }
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `resume_${resumeId || 'download'}.docx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },
};

