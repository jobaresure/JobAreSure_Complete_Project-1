import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Save, X, BookOpen } from 'lucide-react';
import { profileService } from '../../services/profileService';
import { formatDate, getErrorMessage } from '../../utils';

const schema = z.object({
  degree: z.string().min(1, 'Required'),
  fieldOfStudy: z.string().min(1, 'Required'),
  institutionName: z.string().min(1, 'Required'),
  location: z.string().optional(),
  startDate: z.string().min(1, 'Required'),
  endDate: z.string().optional(),
  isCurrent: z.boolean().optional(),
  grade: z.string().optional(),
  description: z.string().max(500).optional(),
});
type FormData = z.infer<typeof schema>;

const inputClass = 'w-full px-3 py-2.5 rounded-xl border text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
const inputStyle = { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' };

function EduForm({ defaultValues, onSave, onCancel, loading }: { defaultValues?: Partial<FormData>; onSave: (d: FormData) => void; onCancel: () => void; loading?: boolean }) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any, defaultValues });
  const isCurrent = watch('isCurrent');
  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-3 p-4 rounded-xl border" style={{ borderColor: 'var(--color-border)', background: 'var(--color-muted)' }}>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>Degree *</label><input {...register('degree')} placeholder="B.Tech" className={inputClass} style={inputStyle} />{errors.degree && <p className="mt-0.5 text-xs text-red-500">{errors.degree.message}</p>}</div>
        <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>Field of Study *</label><input {...register('fieldOfStudy')} placeholder="Computer Science" className={inputClass} style={inputStyle} />{errors.fieldOfStudy && <p className="mt-0.5 text-xs text-red-500">{errors.fieldOfStudy.message}</p>}</div>
        <div className="col-span-2"><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>Institution *</label><input {...register('institutionName')} placeholder="IIT Bombay" className={inputClass} style={inputStyle} />{errors.institutionName && <p className="mt-0.5 text-xs text-red-500">{errors.institutionName.message}</p>}</div>
        <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>Start Date *</label><input {...register('startDate')} type="date" className={inputClass} style={inputStyle} /></div>
        {!isCurrent && <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>End Date</label><input {...register('endDate')} type="date" className={inputClass} style={inputStyle} /></div>}
        <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-foreground)' }}>Grade/CGPA</label><input {...register('grade')} placeholder="8.5 CGPA" className={inputClass} style={inputStyle} /></div>
      </div>
      <div className="flex items-center gap-2"><input {...register('isCurrent')} type="checkbox" id="edu-isCurrent" className="w-4 h-4 rounded accent-blue-600" /><label htmlFor="edu-isCurrent" className="text-sm" style={{ color: 'var(--color-foreground)' }}>Currently studying</label></div>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white gradient-primary transition-opacity hover:opacity-90 disabled:opacity-60">
          {loading ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
        </button>
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm border transition-colors hover:bg-gray-100 dark:hover:bg-gray-800" style={{ borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}>
          <X className="w-3.5 h-3.5" /> Cancel
        </button>
      </div>
    </form>
  );
}

export function SeekerEducation() {
  const qc = useQueryClient();
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { data: profile, isLoading } = useQuery({ queryKey: ['my-profile'], queryFn: profileService.getMyProfile });

  const addMutation = useMutation({ mutationFn: profileService.addEducation, onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); toast.success('Education added!'); setAddingNew(false); }, onError: (e) => toast.error(getErrorMessage(e)) });
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: string; data: FormData }) => profileService.updateEducation(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); toast.success('Education updated!'); setEditingId(null); }, onError: (e) => toast.error(getErrorMessage(e)) });
  const deleteMutation = useMutation({ mutationFn: profileService.deleteEducation, onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); toast.success('Education removed!'); }, onError: (e) => toast.error(getErrorMessage(e)) });

  const educations = profile?.educations ?? [];

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-foreground)' }}>Education</h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{educations.length} entries</p>
        </div>
        <button onClick={() => setAddingNew(true)} disabled={addingNew} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary shadow-md transition-opacity hover:opacity-90 disabled:opacity-50">
          <Plus className="w-4 h-4" /> Add Education
        </button>
      </div>

      <AnimatePresence>
        {addingNew && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <EduForm onSave={(data) => addMutation.mutate(data)} onCancel={() => setAddingNew(false)} loading={addMutation.isPending} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {isLoading ? Array.from({ length: 2 }).map((_, i) => <div key={i} className="card p-4 h-24 shimmer" />) :
          educations.length === 0 ? (
            <div className="card p-8 text-center"><BookOpen className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--color-muted-foreground)' }} /><p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>No education added yet</p></div>
          ) : educations.map((edu) => (
            <motion.div key={edu.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {editingId === edu.id ? (
                <EduForm defaultValues={{ ...edu, endDate: edu.endDate ?? '', location: edu.location ?? '', grade: edu.grade ?? '', description: edu.description ?? undefined }} onSave={(data) => updateMutation.mutate({ id: edu.id, data })} onCancel={() => setEditingId(null)} loading={updateMutation.isPending} />
              ) : (
                <div className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-foreground)' }}>{edu.degree} in {edu.fieldOfStudy}</p>
                      <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{edu.institutionName}{edu.location && ` · ${edu.location}`}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--color-muted-foreground)' }}>
                        {formatDate(edu.startDate, 'MMM yyyy')} – {edu.isCurrent ? 'Present' : formatDate(edu.endDate, 'MMM yyyy')}
                        {edu.grade && ` · ${edu.grade}`}
                      </p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => setEditingId(edu.id)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-blue-600"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(edu.id); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
      </div>
    </div>
  );
}
