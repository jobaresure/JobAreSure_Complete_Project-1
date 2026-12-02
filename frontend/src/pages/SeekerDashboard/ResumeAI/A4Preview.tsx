import React from 'react';
import { ResumeData } from '../../../types/resume';
import { Mail, Phone, MapPin, Globe, Share2, Code } from 'lucide-react';

interface A4PreviewProps {
  resumeData: ResumeData;
  template?: string;
  className?: string;
}

export const A4Preview: React.FC<A4PreviewProps> = ({
  resumeData,
  template = 'modern_ats',
  className = '',
}) => {
  const pd = resumeData.personal_details || {};
  const currentTemplate = template || resumeData.template || 'modern_ats';

  // Template accent colors
  const accentColors: Record<string, { primary: string; secondary: string; border: string }> = {
    modern_ats: { primary: '#0f172a', secondary: '#2563eb', border: '#e2e8f0' },
    classic: { primary: '#1e293b', secondary: '#475569', border: '#cbd5e1' },
    developer: { primary: '#0369a1', secondary: '#0284c7', border: '#bae6fd' },
    fresher: { primary: '#047857', secondary: '#059669', border: '#a7f3d0' },
  };

  const palette = accentColors[currentTemplate] || accentColors.modern_ats;

  const isCenteredHeader = currentTemplate === 'classic' || currentTemplate === 'fresher';

  return (
    <div className={`w-full flex justify-center ${className}`}>
      {/* Realistic A4 Paper (Aspect Ratio 1 : 1.414) */}
      <div
        id="resume-a4-preview"
        className="w-full max-w-[210mm] min-h-[297mm] bg-white text-gray-800 p-8 sm:p-12 shadow-2xl rounded-sm transition-all text-xs sm:text-sm font-sans relative flex flex-col justify-between select-text overflow-hidden"
        style={{ color: '#334155', background: '#ffffff' }}
      >
        <div>
          {/* Header */}
          <div className={`mb-6 border-b pb-4 ${isCenteredHeader ? 'text-center' : 'text-left'}`} style={{ borderColor: palette.secondary }}>
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight uppercase mb-1"
              style={{ color: palette.primary }}
            >
              {pd.name || 'YOUR FULL NAME'}
            </h1>
            {pd.job_title && (
              <p className="text-sm font-semibold tracking-wide uppercase mb-2" style={{ color: palette.secondary }}>
                {pd.job_title}
              </p>
            )}

            {/* Contact info strip */}
            <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-600 ${isCenteredHeader ? 'justify-center' : 'justify-start'}`}>
              {pd.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.email}
                </span>
              )}
              {pd.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.phone}
                </span>
              )}
              {pd.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.location}
                </span>
              )}
              {pd.website && (
                <span className="flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.website}
                </span>
              )}
              {pd.linkedin && (
                <span className="flex items-center gap-1">
                  <Share2 className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.linkedin}
                </span>
              )}
              {pd.github && (
                <span className="flex items-center gap-1">
                  <Code className="w-3.5 h-3.5 shrink-0" style={{ color: palette.secondary }} />
                  {pd.github}
                </span>
              )}
            </div>
          </div>

          {/* Professional Summary */}
          {resumeData.summary && (
            <div className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                Professional Summary
              </h2>
              <div className="h-0.5 w-full mb-2" style={{ background: palette.border }} />
              <p className="text-xs leading-relaxed text-gray-700 whitespace-pre-wrap">{resumeData.summary}</p>
            </div>
          )}

          {/* Experience */}
          {resumeData.experience && resumeData.experience.length > 0 && (
            <div className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                Work Experience
              </h2>
              <div className="h-0.5 w-full mb-3" style={{ background: palette.border }} />
              <div className="space-y-3.5">
                {resumeData.experience.map((exp, idx) => (
                  <div key={exp.id || idx}>
                    <div className="flex flex-wrap justify-between items-baseline">
                      <span className="font-bold text-gray-900 text-xs">
                        {exp.role || 'Role'} <span className="font-medium text-gray-600">— {exp.company || 'Company'}</span>
                      </span>
                      {exp.duration && <span className="text-[11px] text-gray-500 font-medium">{exp.duration}</span>}
                    </div>
                    {exp.location && <p className="text-[11px] text-gray-500 italic mb-1">{exp.location}</p>}
                    {exp.description && (
                      <div className="text-xs text-gray-700 leading-relaxed space-y-1">
                        {exp.description.split('\n').map((line, lIdx) =>
                          line.trim() ? (
                            <p key={lIdx} className="pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-gray-400">
                              {line.replace(/^•\s*/, '')}
                            </p>
                          ) : null
                        )}
                      </div>
                    )}
                    {exp.achievements && (
                      <p className="text-xs text-gray-700 mt-1 pl-3 font-medium">
                        <span className="font-semibold text-gray-900">Key Achievement: </span>
                        {exp.achievements}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {resumeData.education && resumeData.education.length > 0 && (
            <div className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                Education
              </h2>
              <div className="h-0.5 w-full mb-3" style={{ background: palette.border }} />
              <div className="space-y-2">
                {resumeData.education.map((edu, idx) => (
                  <div key={edu.id || idx} className="flex flex-wrap justify-between items-baseline">
                    <div>
                      <span className="font-bold text-gray-900 text-xs">{edu.degree || 'Degree'}</span>
                      {edu.institution && <span className="text-gray-600 text-xs"> — {edu.institution}</span>}
                      {edu.grade && <span className="text-gray-500 text-xs"> | Grade: {edu.grade}</span>}
                    </div>
                    {edu.year && <span className="text-[11px] text-gray-500 font-medium">{edu.year}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Projects */}
          {resumeData.projects && resumeData.projects.length > 0 && (
            <div className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                Key Projects
              </h2>
              <div className="h-0.5 w-full mb-3" style={{ background: palette.border }} />
              <div className="space-y-3">
                {resumeData.projects.map((proj, idx) => (
                  <div key={proj.id || idx}>
                    <div className="flex justify-between items-baseline">
                      <span className="font-bold text-gray-900 text-xs">
                        {proj.title || 'Project Title'}
                        {proj.tech && <span className="font-normal italic text-gray-500 text-xs"> | Tech: {proj.tech}</span>}
                      </span>
                      {proj.link && (
                        <a href={proj.link} target="_blank" rel="noreferrer" className="text-[11px] text-blue-600 hover:underline">
                          Link ↗
                        </a>
                      )}
                    </div>
                    {proj.description && <p className="text-xs text-gray-700 mt-0.5 pl-3 leading-relaxed">{proj.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {resumeData.skills && resumeData.skills.length > 0 && (
            <div className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                Skills & Expertise
              </h2>
              <div className="h-0.5 w-full mb-2" style={{ background: palette.border }} />
              <div className="flex flex-wrap gap-1.5">
                {resumeData.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-800 border border-gray-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Certifications & Achievements */}
          {((resumeData.certifications && resumeData.certifications.length > 0) ||
            (resumeData.achievements && resumeData.achievements.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {resumeData.certifications && resumeData.certifications.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                    Certifications
                  </h2>
                  <div className="h-0.5 w-full mb-2" style={{ background: palette.border }} />
                  <ul className="text-xs text-gray-700 space-y-1">
                    {resumeData.certifications.map((c, idx) => (
                      <li key={c.id || idx}>
                        <span className="font-semibold text-gray-900">• {c.name}</span>
                        {c.issuer && <span className="text-gray-500"> ({c.issuer})</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resumeData.achievements && resumeData.achievements.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: palette.secondary }}>
                    Achievements
                  </h2>
                  <div className="h-0.5 w-full mb-2" style={{ background: palette.border }} />
                  <ul className="text-xs text-gray-700 space-y-1">
                    {resumeData.achievements.map((a, idx) => (
                      <li key={a.id || idx}>
                        <span className="font-semibold text-gray-900">• {a.title}</span>
                        {a.description && <span className="text-gray-600">: {a.description}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-4 border-t text-[10px] text-gray-400 flex justify-between items-center" style={{ borderColor: palette.border }}>
          <span>ATS Ready — JobAreSure Resume AI</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    </div>
  );
};
