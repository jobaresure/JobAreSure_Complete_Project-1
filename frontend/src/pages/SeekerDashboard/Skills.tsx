import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Plus, X, Star } from 'lucide-react';
import { profileService } from '../../services/profileService';
import { skillService } from '../../services/skillService';
import { useDebounce } from '../../hooks/useDebounce';
import { ProficiencyLevel } from '../../types';
import { getErrorMessage } from '../../utils';

const PROFICIENCY_COLORS: Record<ProficiencyLevel, string> = {
  BEGINNER: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  INTERMEDIATE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  ADVANCED: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  EXPERT: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const schema = z.object({
  skillName: z.string().min(1, 'Enter a skill name'),
  proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  yearsOfExperience: z.coerce.number().min(0).max(50).optional(),
});
type FormData = z.infer<typeof schema>;

const inputClass = 'w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

export function SeekerSkills() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { data: profile, isLoading } = useQuery({ queryKey: ['my-profile'], queryFn: profileService.getMyProfile });

  const { data: skillSuggestions } = useQuery({
    queryKey: ['skills', debouncedSearch],
    queryFn: () => skillService.listSkills({ keyword: debouncedSearch, size: 8 }),
    enabled: debouncedSearch.length > 1,
  });

  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { proficiency: 'INTERMEDIATE' },
  });

  const addMutation = useMutation({
    mutationFn: profileService.addSkill,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); toast.success('Skill added!'); reset({ proficiency: 'INTERMEDIATE' }); setSearchTerm(''); setShowForm(false); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const removeMutation = useMutation({
    mutationFn: profileService.removeSkill,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); toast.success('Skill removed!'); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const onSubmit = (data: FormData) => {
    addMutation.mutate({
      skillName: data.skillName,
      proficiency: data.proficiency,
      yearsOfExperience: data.yearsOfExperience,
    });
  };

  const skills = profile?.skills ?? [];

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Skills</h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{skills.length} skills added</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90">
          <Plus className="w-4 h-4" /> Add Skill
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-4">
          <h2 className="font-semibold text-sm" style={{ color: 'var(--color-foreground)' }}>Add a New Skill</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="relative">
              <input
                placeholder="Search for a skill (e.g. React, Python)…"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setValue('skillName', e.target.value); }}
                className={inputClass}
                style={inputStyle}
              />
              {skillSuggestions?.content.length ? (
                <div className="absolute top-full left-0 right-0 mt-1 z-10 rounded-xl border shadow-xl overflow-hidden" style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
                  {skillSuggestions.content.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => { setValue('skillName', skill.name); setSearchTerm(skill.name); }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      style={{ color: 'var(--color-foreground)' }}
                    >
                      <span className="font-medium">{skill.name}</span>
                      {skill.category && <span className="ml-2 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{skill.category}</span>}
                    </button>
                  ))}
                </div>
              ) : null}
              {errors.skillName && <p className="mt-1 text-xs text-red-500">{errors.skillName.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Proficiency</label>
                <select {...register('proficiency')} className={inputClass} style={inputStyle}>
                  {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] as ProficiencyLevel[]).map((p) => (
                    <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-foreground)' }}>Years of Exp.</label>
                <input {...register('yearsOfExperience')} type="number" min="0" step="0.5" placeholder="3" className={inputClass} style={inputStyle} />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" id="add-skill-submit" disabled={addMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white gradient-primary transition-opacity hover:opacity-90 disabled:opacity-60">
                {addMutation.isPending ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                Add Skill
              </button>
              <button type="button" onClick={() => { setShowForm(false); reset(); setSearchTerm(''); }}
                className="px-4 py-2 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Skills grid */}
      <div className="card p-5">
        {isLoading ? (
          <div className="flex flex-wrap gap-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-8 w-24 rounded-full shimmer" />)}</div>
        ) : skills.length === 0 ? (
          <div className="text-center py-8">
            <Star className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--color-muted-foreground)' }} />
            <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>No skills added yet</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <motion.div
                key={skill.id}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="group flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all hover:shadow-sm"
                style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}
              >
                <span className="text-sm font-medium" style={{ color: 'var(--color-foreground)' }}>{skill.skillName}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PROFICIENCY_COLORS[skill.proficiency]}`}>
                  {skill.proficiency.charAt(0) + skill.proficiency.slice(1).toLowerCase()}
                </span>
                {skill.yearsOfExperience != null && (
                  <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{skill.yearsOfExperience}y</span>
                )}
                <button
                  onClick={() => { if (confirm('Remove skill?')) removeMutation.mutate(skill.id); }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 ml-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
