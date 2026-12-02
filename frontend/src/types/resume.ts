export interface PersonalDetails {
  name: string;
  email: string;
  phone: string;
  location: string;
  job_title: string;
  website: string;
  linkedin: string;
  github: string;
}

export interface Education {
  id?: string;
  degree: string;
  institution: string;
  year: string;
  grade: string;
  location: string;
  description: string;
}

export interface Experience {
  id?: string;
  role: string;
  company: string;
  duration: string;
  location: string;
  description: string;
  achievements: string;
}

export interface Project {
  id?: string;
  title: string;
  tech: string;
  description: string;
  link: string;
}

export interface Certification {
  id?: string;
  name: string;
  issuer: string;
  year: string;
}

export interface Achievement {
  id?: string;
  title: string;
  description: string;
  year: string;
}

export interface Language {
  id?: string;
  language: string;
  proficiency: string;
}

export interface ResumeData {
  personal_details: PersonalDetails;
  summary: string;
  education: Education[];
  experience: Experience[];
  projects: Project[];
  skills: string[];
  certifications: Certification[];
  achievements: Achievement[];
  languages: Language[];
  template: string;
}

export interface ATSResult {
  score: number;
  grade: string;
  strengths: string[];
  improvements: string[];
  missing_keywords: string[];
  formatting_issues: string[];
  suggestions: string[];
}

export interface TailorResult {
  match_score: number;
  matched_skills: string[];
  missing_keywords: string[];
  tailored_summary: string;
  recommendations: string[];
}

export interface TranscriptionResult {
  success: boolean;
  transcript: string;
  original_transcript?: string;
  english_transcript?: string;
  detected_language?: string;
  language_name?: string;
  language_probability?: number;
  is_translated?: boolean;
  duration?: number;
  filename?: string;
}

export interface ExtractionResult {
  resumeData: ResumeData;
  missing_fields?: string[];
  clarification_questions?: string[];
}

export interface ResumeModel {
  id: number;
  title: string;
  template: string;
  resume_data: ResumeData;
  resume_file?: string | null;
  score: number;
  suggestions: string[];
  generated_at?: string | null;
  updated_at?: string | null;
}

// Defensive normalization layer to fix null/undefined/missing string issues
export function normalizeResumeData(data?: Partial<ResumeData> | null): ResumeData {
  if (!data) {
    return {
      personal_details: {
        name: '',
        email: '',
        phone: '',
        location: '',
        job_title: '',
        website: '',
        linkedin: '',
        github: '',
      },
      summary: '',
      education: [],
      experience: [],
      projects: [],
      skills: [],
      certifications: [],
      achievements: [],
      languages: [],
      template: 'modern_ats',
    };
  }

  const pd = (data?.personal_details || {}) as Record<string, any>;

  return {
    personal_details: {
      name: String(pd.name || '').trim(),
      email: String(pd.email || '').trim(),
      phone: String(pd.phone || '').trim(),
      location: String(pd.location || '').trim(),
      job_title: String(pd.job_title || '').trim(),
      website: String(pd.website || '').trim(),
      linkedin: String(pd.linkedin || '').trim(),
      github: String(pd.github || '').trim(),
    },
    summary: String(data.summary || '').trim(),
    education: Array.isArray(data.education)
      ? data.education.map((e) => ({
          id: e.id || Math.random().toString(36).substring(2, 9),
          degree: String(e.degree || '').trim(),
          institution: String(e.institution || '').trim(),
          year: String(e.year || '').trim(),
          grade: String(e.grade || '').trim(),
          location: String(e.location || '').trim(),
          description: String(e.description || '').trim(),
        }))
      : [],
    experience: Array.isArray(data.experience)
      ? data.experience.map((e) => ({
          id: e.id || Math.random().toString(36).substring(2, 9),
          role: String(e.role || '').trim(),
          company: String(e.company || '').trim(),
          duration: String(e.duration || '').trim(),
          location: String(e.location || '').trim(),
          description: String(e.description || '').trim(),
          achievements: String(e.achievements || '').trim(),
        }))
      : [],
    projects: Array.isArray(data.projects)
      ? data.projects.map((p) => ({
          id: p.id || Math.random().toString(36).substring(2, 9),
          title: String(p.title || '').trim(),
          tech: String(p.tech || '').trim(),
          description: String(p.description || '').trim(),
          link: String(p.link || '').trim(),
        }))
      : [],
    skills: Array.isArray(data.skills)
      ? data.skills.map((s) => String(s || '').trim()).filter(Boolean)
      : [],
    certifications: Array.isArray(data.certifications)
      ? data.certifications.map((c) => ({
          id: c.id || Math.random().toString(36).substring(2, 9),
          name: String(c.name || '').trim(),
          issuer: String(c.issuer || '').trim(),
          year: String(c.year || '').trim(),
        }))
      : [],
    achievements: Array.isArray(data.achievements)
      ? data.achievements.map((a) => ({
          id: a.id || Math.random().toString(36).substring(2, 9),
          title: String(a.title || '').trim(),
          description: String(a.description || '').trim(),
          year: String(a.year || '').trim(),
        }))
      : [],
    languages: Array.isArray(data.languages)
      ? data.languages.map((l) => ({
          id: l.id || Math.random().toString(36).substring(2, 9),
          language: String(l.language || '').trim(),
          proficiency: String(l.proficiency || '').trim(),
        }))
      : [],
    template: String(data.template || 'modern_ats').trim(),
  };
}
