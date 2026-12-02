import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Bookmark, BookmarkCheck, Lightbulb, Brain, BookOpen, Sparkles, Filter } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { COMPANY_CONFIGS, COMPANY_QUESTIONS, type Difficulty, type PracticeQuestion } from '../../data/practice';

const BOOKMARK_KEY = 'jobaresure_bookmarked_questions';

function getBookmarks(): number[] {
  try { return JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? '[]'); } catch { return []; }
}
function saveBookmarks(ids: number[]) { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(ids)); }

export function CompanyPractice() {
  const { companySlug, category: urlCategory } = useParams<{ companySlug: string; category?: string }>();
  const navigate = useNavigate();
  const company = COMPANY_CONFIGS.find((c) => c.slug === companySlug);

  const questions = useMemo(() =>
    COMPANY_QUESTIONS.filter((q) => q.company === companySlug),
    [companySlug]
  );

  const [activeCategory, setActiveCategory] = useState<string>(urlCategory ?? 'All');
  const [difficulty, setDifficulty] = useState<'All' | Difficulty>('All');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<number[]>(getBookmarks);
  const [currentIndex, setCurrentIndex] = useState(0);

  const filteredQuestions = useMemo(() => {
    let result = questions;
    if (activeCategory !== 'All') result = result.filter((q) => q.topic === activeCategory);
    if (difficulty !== 'All') result = result.filter((q) => q.difficulty === difficulty);
    return result;
  }, [questions, activeCategory, difficulty]);

  const toggleBookmark = (id: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveBookmarks(next);
      return next;
    });
  };

  const categories = ['All', ...(company?.categories ?? [])];

  if (!company) {
    return (
      <PublicLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-foreground)' }}>Company not found</h2>
            <Link to="/practice" className="text-blue-600 dark:text-blue-400 text-sm hover:underline">← Back to Practice</Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="min-h-screen">
        {/* ── Header ─────────────────────────────────────────── */}
        <section className="gradient-hero py-16 sm:py-20 px-4 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-20 -right-20 w-[300px] h-[300px] rounded-full blur-[80px]" style={{ background: company.color + '15' }} />
          </div>
          <div className="max-w-4xl mx-auto relative z-10">
            <Link to="/practice" className="inline-flex items-center gap-1.5 text-sm text-blue-300/70 hover:text-blue-300 transition-colors mb-6">
              <ArrowLeft className="w-4 h-4" /> All Practice
            </Link>
            <div className="flex items-center gap-4 mb-4">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg"
                style={{ background: company.color }}
              >
                {company.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white">{company.name}</h1>
                <p className="text-blue-200/60 text-sm mt-1">Interview Preparation Questions</p>
              </div>
            </div>
            <p className="text-blue-200/50 text-sm max-w-xl">{company.description}</p>
          </div>
        </section>

        {/* ── Filters ────────────────────────────────────────── */}
        <section className="py-6 px-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="max-w-4xl mx-auto">
            {/* Category tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { setActiveCategory(cat); setCurrentIndex(0); setExpandedId(null); }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  style={activeCategory !== cat ? { color: 'var(--color-muted-foreground)', border: '1px solid var(--color-border)' } : {}}
                >
                  {cat}
                </button>
              ))}
            </div>
            {/* Difficulty filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => { setDifficulty(d); setCurrentIndex(0); setExpandedId(null); }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    difficulty === d
                      ? d === 'Easy' ? 'badge-easy' : d === 'Medium' ? 'badge-medium' : d === 'Hard' ? 'badge-hard' : 'bg-blue-600 text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  style={difficulty !== d ? { color: 'var(--color-muted-foreground)' } : {}}
                >
                  {d}
                </button>
              ))}
              <span className="text-xs ml-auto" style={{ color: 'var(--color-muted-foreground)' }}>
                {filteredQuestions.length} question{filteredQuestions.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </section>

        {/* ── Questions ──────────────────────────────────────── */}
        <section className="py-8 px-4">
          <div className="max-w-4xl mx-auto">
            {filteredQuestions.length === 0 ? (
              <div className="text-center py-16">
                <BookOpen className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-muted-foreground)' }} />
                <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-foreground)' }}>No questions yet</h3>
                <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                  Questions for this category are coming soon.
                </p>
              </div>
            ) : (
              <>
                {/* Progress */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>
                      Question {currentIndex + 1} of {filteredQuestions.length}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${((currentIndex + 1) / filteredQuestions.length) * 100}%` }} />
                  </div>
                </div>

                {/* Question cards */}
                <div className="space-y-4">
                  {filteredQuestions.map((q, idx) => (
                    <QuestionItem
                      key={q.id}
                      question={q}
                      index={idx}
                      isExpanded={expandedId === q.id}
                      isBookmarked={bookmarks.includes(q.id)}
                      onToggleExpand={() => { setExpandedId(expandedId === q.id ? null : q.id); setCurrentIndex(idx); }}
                      onToggleBookmark={() => toggleBookmark(q.id)}
                    />
                  ))}
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between mt-8 pt-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
                  <button
                    onClick={() => { if (currentIndex > 0) { setCurrentIndex(currentIndex - 1); setExpandedId(null); window.scrollTo({ top: 300, behavior: 'smooth' }); } }}
                    disabled={currentIndex === 0}
                    className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-4 h-4" /> Previous
                  </button>
                  <button
                    onClick={() => { if (currentIndex < filteredQuestions.length - 1) { setCurrentIndex(currentIndex + 1); setExpandedId(null); window.scrollTo({ top: 300, behavior: 'smooth' }); } }}
                    disabled={currentIndex >= filteredQuestions.length - 1}
                    className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

/* ── Question Item Component ─────────────────────────────────── */
function QuestionItem({ question: q, index, isExpanded, isBookmarked, onToggleExpand, onToggleBookmark }: {
  question: PracticeQuestion; index: number; isExpanded: boolean; isBookmarked: boolean;
  onToggleExpand: () => void; onToggleBookmark: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.03 }}
      className="card-premium overflow-hidden"
    >
      {/* Question header */}
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
              q.difficulty === 'Easy' ? 'badge-easy' : q.difficulty === 'Medium' ? 'badge-medium' : 'badge-hard'
            }`}>
              {q.difficulty}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>
              {q.topic}
            </span>
          </div>
          <button
            onClick={onToggleBookmark}
            className="p-1.5 rounded-lg transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/15 shrink-0 cursor-pointer"
            aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
          >
            {isBookmarked ? (
              <BookmarkCheck className="w-4 h-4 text-blue-600" />
            ) : (
              <Bookmark className="w-4 h-4" style={{ color: 'var(--color-muted-foreground)' }} />
            )}
          </button>
        </div>

        <h3 className="font-semibold text-[15px] leading-relaxed mb-4" style={{ color: 'var(--color-foreground)' }}>
          {q.question}
        </h3>

        <button
          onClick={onToggleExpand}
          className="btn-secondary text-xs py-1.5 px-3.5 cursor-pointer"
        >
          {isExpanded ? 'Hide Answer' : 'Show Answer'}
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Answer panel */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 space-y-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
              {/* Answer */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-primary)' }}>Answer</h4>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>{q.answer}</p>
              </div>

              {/* Explanation */}
              <div className="p-4 rounded-xl" style={{ background: 'var(--color-muted)' }}>
                <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-muted-foreground)' }}>Explanation</h4>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>{q.explanation}</p>
              </div>

              {/* Interview Tip */}
              <div className="p-4 rounded-xl border" style={{ borderColor: 'var(--color-border)', background: 'rgba(59, 130, 246, 0.04)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Interview Tip</h4>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>{q.interviewTip}</p>
              </div>

              {/* Trick */}
              <div className="p-4 rounded-xl border" style={{ borderColor: 'var(--color-border)', background: 'rgba(99, 102, 241, 0.04)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="w-4 h-4 text-indigo-500" />
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Remember This</h4>
                </div>
                <pre className="text-sm leading-relaxed whitespace-pre-wrap font-mono" style={{ color: 'var(--color-foreground)' }}>{q.trick}</pre>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {q.tags.map((tag) => (
                  <span key={tag} className="px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
