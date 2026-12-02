/* ══════════════════════════════════════════════════════════════
   PRACTICE DATA TYPES
   Backend-ready interfaces for the practice system
   ══════════════════════════════════════════════════════════════ */

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface PracticeQuestion {
  id: number;
  category: 'company' | 'language';
  /** Populated when category === 'company' */
  company?: string;
  /** Populated when category === 'language' */
  language?: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  answer: string;
  explanation: string;
  interviewTip: string;
  trick: string;
  tags: string[];
}

export interface CompanyConfig {
  slug: string;
  name: string;
  color: string;
  description: string;
  categories: string[];
}

export interface LanguageConfig {
  slug: string;
  name: string;
  color: string;
  group: 'Programming' | 'Web & Frameworks' | 'CS Fundamentals' | 'AI & Data' | 'Tools & Cloud';
  categories: string[];
}
