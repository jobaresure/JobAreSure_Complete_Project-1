import axiosInstance, { extractData } from '../api/axiosInstance';

export interface AIGeneratedJob {
  title: string;
  category: string;
  description: string;
  requirements: string;
  skills: string[];
  experience_min: number;
  experience_max: number;
  salary_min: number;
  salary_max: number;
  location: string;
  employment_type: string;
}

export interface QualityAuditResult {
  score: number;
  grade: string;
  missing_fields: string[];
  warnings: string[];
  suggestions: string[];
  passed: boolean;
}

export interface CandidateMatchAnalysis {
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  relevant_experience: string;
  potential_gaps: string;
  explanation: string;
}

export interface MatchedApplicant {
  id: number;
  status: string;
  cover_letter?: string;
  applied_at?: string;
  applicant: {
    id: number;
    name: string;
    email: string;
    phone?: string;
    education?: string;
    skills: string[];
    experience_years?: number;
    location?: string;
  };
  ai_match: CandidateMatchAnalysis;
}

export const recruiterAiService = {
  async generateJobFromPrompt(prompt: string): Promise<AIGeneratedJob> {
    const res = await axiosInstance.post('/jobs/ai-generate', { prompt });
    return extractData<AIGeneratedJob>(res);
  },

  async auditJobQuality(jobData: Partial<AIGeneratedJob>): Promise<QualityAuditResult> {
    const res = await axiosInstance.post('/jobs/ai-audit', jobData);
    return extractData<QualityAuditResult>(res);
  },

  async getMatchedCandidates(jobId: number): Promise<MatchedApplicant[]> {
    const res = await axiosInstance.get(`/applications/job/${jobId}/matched-candidates`);
    return extractData<MatchedApplicant[]>(res);
  },
};
