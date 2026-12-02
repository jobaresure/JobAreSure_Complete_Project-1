import { useState, useCallback } from 'react';

const STORAGE_KEY = 'jobaresure_saved_jobs';

function load(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function save(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

export function useSavedJobs() {
  const [savedJobIds, setSavedJobIds] = useState<string[]>(load);

  const isSaved = useCallback((id: string) => savedJobIds.includes(id), [savedJobIds]);

  const toggleSave = useCallback((id: string) => {
    setSavedJobIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      save(next);
      return next;
    });
  }, []);

  return { savedJobIds, isSaved, toggleSave };
}
