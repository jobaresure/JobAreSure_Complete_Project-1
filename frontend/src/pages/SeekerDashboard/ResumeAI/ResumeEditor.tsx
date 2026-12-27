import React, { useState } from 'react';
import {
  User, Briefcase, GraduationCap, FolderKanban, Star, Award,
  Globe, Plus, Trash2, Sparkles, Mic, MicOff, RefreshCw, Layout, UserCheck
} from 'lucide-react';
import { ResumeData, Education, Experience, Project, Certification, Achievement, Language } from '../../../types/resume';
import { profileService } from '../../../services/profileService';
import { toast } from 'react-hot-toast';

interface ResumeEditorProps {
  resumeData: ResumeData;
  onChange: (updated: ResumeData) => void;
  onOpenPolish: (section: string, content: string) => void;
  onOpenATS: () => void;
}

export const ResumeEditor: React.FC<ResumeEditorProps> = ({
  resumeData,
  onChange,
  onOpenPolish,
  onOpenATS,
}) => {
  const [activeTab, setActiveTab] = useState<string>('personal');
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  const pd = resumeData.personal_details || {};

  const updatePersonal = (field: string, val: string) => {
    onChange({
      ...resumeData,
      personal_details: {
        ...pd,
        [field]: val,
      },
    });
  };

  // Profile Autofill Action
  const handleAutofillFromProfile = async () => {
    setIsAutofilling(true);
    try {
      const profile = await profileService.getMyProfile();
      if (profile) {
        const profileName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
        const updatedSkills = Array.from(
          new Set([...(resumeData.skills || []), ...(profile.skills?.map((s) => s.skillName) || [])])
        );

        onChange({
          ...resumeData,
          personal_details: {
            ...pd,
            name: profileName || pd.name,
            email: profile.email || pd.email,
            phone: profile.phone || pd.phone,
            location: profile.currentLocation || pd.location,
            job_title: profile.headline || pd.job_title,
            linkedin: profile.linkedinUrl || pd.linkedin,
            github: profile.githubUrl || pd.github,
            website: profile.portfolioUrl || pd.website,
          },
          skills: updatedSkills,
        });
        toast.success('Profile details autofilled successfully!');
      }
    } catch (err) {
      console.error('Autofill error:', err);
      toast.error('Could not fetch profile data.');
    } finally {
      setIsAutofilling(false);
    }
  };

  // Voice Input Speech-to-Text
  const handleVoiceInput = (targetField: string) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      toast('Listening… Speak now!', { icon: '🎙️' });
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (targetField === 'summary') {
        onChange({ ...resumeData, summary: (resumeData.summary + ' ' + transcript).trim() });
      }
      setIsRecording(false);
      toast.success('Voice transcript added!');
    };

    recognition.onerror = () => {
      setIsRecording(false);
      toast.error('Voice recognition failed or permission denied.');
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  // Helper Array Managers
  const addExperience = () => {
    const newExp: Experience = {
      id: Math.random().toString(36).substring(2, 9),
      role: '',
      company: '',
      duration: '',
      location: '',
      description: '',
      achievements: '',
    };
    onChange({ ...resumeData, experience: [...(resumeData.experience || []), newExp] });
  };

  const updateExperience = (idx: number, field: keyof Experience, val: string) => {
    const list = [...(resumeData.experience || [])];
    list[idx] = { ...list[idx], [field]: val };
    onChange({ ...resumeData, experience: list });
  };

  const removeExperience = (idx: number) => {
    const list = [...(resumeData.experience || [])];
    list.splice(idx, 1);
    onChange({ ...resumeData, experience: list });
  };

  const addEducation = () => {
    const newEdu: Education = {
      id: Math.random().toString(36).substring(2, 9),
      degree: '',
      institution: '',
      year: '',
      grade: '',
      location: '',
      description: '',
    };
    onChange({ ...resumeData, education: [...(resumeData.education || []), newEdu] });
  };

  const updateEducation = (idx: number, field: keyof Education, val: string) => {
    const list = [...(resumeData.education || [])];
    list[idx] = { ...list[idx], [field]: val };
    onChange({ ...resumeData, education: list });
  };

  const removeEducation = (idx: number) => {
    const list = [...(resumeData.education || [])];
    list.splice(idx, 1);
    onChange({ ...resumeData, education: list });
  };

  const addProject = () => {
    const newProj: Project = {
      id: Math.random().toString(36).substring(2, 9),
      title: '',
      tech: '',
      description: '',
      link: '',
    };
    onChange({ ...resumeData, projects: [...(resumeData.projects || []), newProj] });
  };

  const updateProject = (idx: number, field: keyof Project, val: string) => {
    const list = [...(resumeData.projects || [])];
    list[idx] = { ...list[idx], [field]: val };
    onChange({ ...resumeData, projects: list });
  };

  const removeProject = (idx: number) => {
    const list = [...(resumeData.projects || [])];
    list.splice(idx, 1);
    onChange({ ...resumeData, projects: list });
  };

  const handleAddSkill = () => {
    if (newSkill.trim()) {
      const skills = Array.from(new Set([...(resumeData.skills || []), newSkill.trim()]));
      onChange({ ...resumeData, skills });
      setNewSkill('');
    }
  };

  const removeSkill = (idx: number) => {
    const list = [...(resumeData.skills || [])];
    list.splice(idx, 1);
    onChange({ ...resumeData, skills: list });
  };

  const TABS = [
    { id: 'personal', label: 'Personal Details', icon: User },
    { id: 'summary', label: 'Summary', icon: Sparkles },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'skills', label: 'Skills', icon: Star },
    { id: 'more', label: 'Certifications & More', icon: Award },
    { id: 'template', label: 'Templates', icon: Layout },
  ];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
      {/* Action Header */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleAutofillFromProfile}
            disabled={isAutofilling}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
          >
            {isAutofilling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
            Autofill from Profile
          </button>
        </div>

        <button
          onClick={onOpenATS}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-sm hover:opacity-90 transition-opacity"
        >
          <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
          Run ATS Audit
        </button>
      </div>

      {/* Tabs list */}
      <div className="flex overflow-x-auto border-b border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-800/20 px-2 py-1 scrollbar-none">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Form Content Body */}
      <div className="p-5 flex-1 overflow-y-auto space-y-5">
        {/* Personal Details Tab */}
        {activeTab === 'personal' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={pd.name}
                  onChange={(e) => updatePersonal('name', e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Job Title</label>
                <input
                  type="text"
                  value={pd.job_title}
                  onChange={(e) => updatePersonal('job_title', e.target.value)}
                  placeholder="e.g. Full Stack Developer"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                <input
                  type="email"
                  value={pd.email}
                  onChange={(e) => updatePersonal('email', e.target.value)}
                  placeholder="john@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={pd.phone}
                  onChange={(e) => updatePersonal('phone', e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Location</label>
                <input
                  type="text"
                  value={pd.location}
                  onChange={(e) => updatePersonal('location', e.target.value)}
                  placeholder="New York, NY"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">LinkedIn Profile</label>
                <input
                  type="text"
                  value={pd.linkedin}
                  onChange={(e) => updatePersonal('linkedin', e.target.value)}
                  placeholder="linkedin.com/in/johndoe"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">GitHub Profile</label>
                <input
                  type="text"
                  value={pd.github}
                  onChange={(e) => updatePersonal('github', e.target.value)}
                  placeholder="github.com/johndoe"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Personal Website</label>
                <input
                  type="text"
                  value={pd.website}
                  onChange={(e) => updatePersonal('website', e.target.value)}
                  placeholder="johndoe.dev"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Summary Tab */}
        {activeTab === 'summary' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Professional Summary</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleVoiceInput('summary')}
                  className={`p-1.5 rounded-lg border transition-colors ${
                    isRecording ? 'bg-red-100 text-red-600 border-red-300 animate-pulse' : 'hover:bg-gray-100 text-gray-600'
                  }`}
                  title="Voice Input (Speak to text)"
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolish('summary', resumeData.summary)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 hover:bg-blue-100"
                >
                  <Sparkles className="w-3.5 h-3.5" /> AI Polish Summary
                </button>
              </div>
            </div>

            <textarea
              rows={6}
              value={resumeData.summary}
              onChange={(e) => onChange({ ...resumeData, summary: e.target.value })}
              placeholder="Write a compelling 2-3 sentence overview highlighting your background, core strengths, and goals..."
              className="w-full p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 leading-relaxed resize-none"
            />
          </div>
        )}

        {/* Experience Tab */}
        {activeTab === 'experience' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Work Experience</h3>
              <button
                type="button"
                onClick={addExperience}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            </div>

            {resumeData.experience?.map((exp, idx) => (
              <div key={exp.id || idx} className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-gray-700 dark:text-gray-300">Role #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPolish('experience', exp.description)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100"
                    >
                      <Sparkles className="w-3 h-3" /> Polish Bullets
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => updateExperience(idx, 'role', e.target.value)}
                    placeholder="Job Role / Title"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                    placeholder="Company Name"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => updateExperience(idx, 'duration', e.target.value)}
                    placeholder="Duration (e.g. 2022 - Present)"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => updateExperience(idx, 'location', e.target.value)}
                    placeholder="Location (e.g. Remote / New York)"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={exp.description}
                  onChange={(e) => updateExperience(idx, 'description', e.target.value)}
                  placeholder="Key responsibilities and achievements (separate lines with bullet points)..."
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 outline-none leading-relaxed resize-none"
                />
              </div>
            ))}
          </div>
        )}

        {/* Education Tab */}
        {activeTab === 'education' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Education Details</h3>
              <button
                type="button"
                onClick={addEducation}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
            </div>

            {resumeData.education?.map((edu, idx) => (
              <div key={edu.id || idx} className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-gray-700 dark:text-gray-300">Degree #{idx + 1}</span>
                  <button type="button" onClick={() => removeEducation(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                    placeholder="Degree / Qualification"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                    placeholder="University / School Name"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={edu.year}
                    onChange={(e) => updateEducation(idx, 'year', e.target.value)}
                    placeholder="Graduation Year (e.g. 2020 - 2024)"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={edu.grade}
                    onChange={(e) => updateEducation(idx, 'grade', e.target.value)}
                    placeholder="Grade / GPA (Optional)"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Key Projects</h3>
              <button
                type="button"
                onClick={addProject}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>

            {resumeData.projects?.map((proj, idx) => (
              <div key={proj.id || idx} className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-gray-700 dark:text-gray-300">Project #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPolish('project', proj.description)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200"
                    >
                      <Sparkles className="w-3 h-3" /> Polish Description
                    </button>
                    <button type="button" onClick={() => removeProject(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => updateProject(idx, 'title', e.target.value)}
                    placeholder="Project Title"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={proj.tech}
                    onChange={(e) => updateProject(idx, 'tech', e.target.value)}
                    placeholder="Technologies Used (e.g. React, Python)"
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={proj.description}
                  onChange={(e) => updateProject(idx, 'description', e.target.value)}
                  placeholder="Project details and key impact..."
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 outline-none leading-relaxed resize-none"
                />
              </div>
            ))}
          </div>
        )}

        {/* Skills Tab */}
        {activeTab === 'skills' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Skills & Technical Expertise</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                placeholder="Add skill (e.g. React.js, Python, SQL) & press Enter"
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 outline-none"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {resumeData.skills?.map((skill, idx) => (
                <span
                  key={idx}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                >
                  {skill}
                  <button type="button" onClick={() => removeSkill(idx)} className="hover:text-red-500">
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Certifications, Achievements & Languages Tab */}
        {activeTab === 'more' && (
          <div className="space-y-6">
            {/* Certifications */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Certifications</h3>
                <button
                  type="button"
                  onClick={() => {
                    const next: Certification = {
                      id: Math.random().toString(36).substring(2, 9),
                      name: '',
                      issuer: '',
                      year: '',
                    };
                    onChange({ ...resumeData, certifications: [...(resumeData.certifications || []), next] });
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Certification
                </button>
              </div>
              {resumeData.certifications?.map((cert, idx) => (
                <div key={cert.id || idx} className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-gray-700 dark:text-gray-300">Certification #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const list = [...(resumeData.certifications || [])];
                        list.splice(idx, 1);
                        onChange({ ...resumeData, certifications: list });
                      }}
                      className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) => {
                        const list = [...(resumeData.certifications || [])];
                        list[idx] = { ...list[idx], name: e.target.value };
                        onChange({ ...resumeData, certifications: list });
                      }}
                      placeholder="Certification Name"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                    />
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) => {
                        const list = [...(resumeData.certifications || [])];
                        list[idx] = { ...list[idx], issuer: e.target.value };
                        onChange({ ...resumeData, certifications: list });
                      }}
                      placeholder="Issuer"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                    />
                    <input
                      type="text"
                      value={cert.year}
                      onChange={(e) => {
                        const list = [...(resumeData.certifications || [])];
                        list[idx] = { ...list[idx], year: e.target.value };
                        onChange({ ...resumeData, certifications: list });
                      }}
                      placeholder="Year"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Achievements */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Honors & Achievements</h3>
                <button
                  type="button"
                  onClick={() => {
                    const next: Achievement = {
                      id: Math.random().toString(36).substring(2, 9),
                      title: '',
                      description: '',
                      year: '',
                    };
                    onChange({ ...resumeData, achievements: [...(resumeData.achievements || []), next] });
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Achievement
                </button>
              </div>
              {resumeData.achievements?.map((ach, idx) => (
                <div key={ach.id || idx} className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-gray-700 dark:text-gray-300">Achievement #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const list = [...(resumeData.achievements || [])];
                        list.splice(idx, 1);
                        onChange({ ...resumeData, achievements: list });
                      }}
                      className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <input
                      type="text"
                      value={ach.title}
                      onChange={(e) => {
                        const list = [...(resumeData.achievements || [])];
                        list[idx] = { ...list[idx], title: e.target.value };
                        onChange({ ...resumeData, achievements: list });
                      }}
                      placeholder="Achievement Title"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                    />
                    <input
                      type="text"
                      value={ach.year}
                      onChange={(e) => {
                        const list = [...(resumeData.achievements || [])];
                        list[idx] = { ...list[idx], year: e.target.value };
                        onChange({ ...resumeData, achievements: list });
                      }}
                      placeholder="Year"
                      className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={ach.description}
                    onChange={(e) => {
                      const list = [...(resumeData.achievements || [])];
                      list[idx] = { ...list[idx], description: e.target.value };
                      onChange({ ...resumeData, achievements: list });
                    }}
                    placeholder="Brief description..."
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 outline-none resize-none"
                  />
                </div>
              ))}
            </div>

            {/* Languages */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Languages
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const next: Language = {
                      id: Math.random().toString(36).substring(2, 9),
                      language: '',
                      proficiency: '',
                    };
                    onChange({ ...resumeData, languages: [...(resumeData.languages || []), next] });
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white gradient-primary"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Language
                </button>
              </div>
              {resumeData.languages?.map((lang, idx) => (
                <div key={lang.id || idx} className="flex items-center gap-2.5 text-xs">
                  <input
                    type="text"
                    value={lang.language}
                    onChange={(e) => {
                      const list = [...(resumeData.languages || [])];
                      list[idx] = { ...list[idx], language: e.target.value };
                      onChange({ ...resumeData, languages: list });
                    }}
                    placeholder="Language (e.g. English, Tamil)"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <input
                    type="text"
                    value={lang.proficiency}
                    onChange={(e) => {
                      const list = [...(resumeData.languages || [])];
                      list[idx] = { ...list[idx], proficiency: e.target.value };
                      onChange({ ...resumeData, languages: list });
                    }}
                    placeholder="Proficiency (e.g. Native, Fluent)"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const list = [...(resumeData.languages || [])];
                      list.splice(idx, 1);
                      onChange({ ...resumeData, languages: list });
                    }}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Template Selector Tab */}
        {activeTab === 'template' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Select Resume Design Template</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'modern_ats', name: 'Modern ATS', desc: 'Clean, high ATS compliance font & layout' },
                { id: 'classic', name: 'Classic Professional', desc: 'Centered traditional executive layout' },
                { id: 'developer', name: 'Modern Developer', desc: 'Sky blue accents tailored for tech roles' },
                { id: 'fresher', name: 'Fresher / Entry', desc: 'Emerald styling emphasizing projects' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChange({ ...resumeData, template: t.id })}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    resumeData.template === t.id
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                      : 'border-gray-200 dark:border-gray-800 hover:border-blue-300'
                  }`}
                >
                  <p className="font-bold text-xs text-gray-900 dark:text-gray-100">{t.name}</p>
                  <p className="text-[11px] text-gray-500 mt-1">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
