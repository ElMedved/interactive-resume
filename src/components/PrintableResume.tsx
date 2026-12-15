import React from 'react';
import { RESUME_DATA } from '../data/resumeData';

const EARLIER_ROLE_IDS = new Set(['exp-screwfix', 'exp-thorntons', 'exp-amrc']);

export const PrintableResume: React.FC = () => {
  const { profile, experience, education, skills, clearances, languages, funFacts } = {
    ...RESUME_DATA,
    funFacts: RESUME_DATA.profile.funFacts,
  };

  const techExperience = experience.filter((exp) => !EARLIER_ROLE_IDS.has(exp.id));
  const earlierExperience = experience.filter((exp) => EARLIER_ROLE_IDS.has(exp.id));
  const cleanGithub = profile.github.replace(/^https?:\/\//, '');
  const cleanLinkedin = profile.linkedin.replace(/^https?:\/\//, '');
  const cleanWebsite = profile.website.replace(/^https?:\/\//, '');

  return (
    <div className="hidden print:block bg-white text-slate-900 px-8 py-6 max-w-4xl mx-auto text-[13px] leading-snug">
      <header className="border-b-2 border-slate-800 pb-3 mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">{profile.name}</h1>
        <p className="text-sm font-semibold text-slate-700 mt-0.5">{profile.title}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5">
          <span>{profile.location}</span>
          <span>•</span>
          <span>{profile.availability}</span>
          {profile.email && (
            <>
              <span>•</span>
              <span>{profile.email}</span>
            </>
          )}
          {cleanWebsite && (
            <>
              <span>•</span>
              <span>{cleanWebsite}</span>
            </>
          )}
          {cleanGithub && (
            <>
              <span>•</span>
              <span>{cleanGithub}</span>
            </>
          )}
          {cleanLinkedin && (
            <>
              <span>•</span>
              <span>{cleanLinkedin}</span>
            </>
          )}
        </div>
      </header>

      <section className="mb-4">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
          Personal Statement
        </h2>
        <p className="text-slate-800 leading-relaxed">{profile.bio}</p>
      </section>

      <section className="mb-4">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          Technical & Engineering Experience
        </h2>
        <div className="space-y-3">
          {techExperience.map((exp) => (
            <div key={exp.id} className="break-inside-avoid">
              <div className="flex justify-between items-baseline gap-2">
                <h3 className="font-bold text-slate-900">
                  {exp.role} — <span className="font-semibold text-slate-700">{exp.company}</span>
                </h3>
                <span className="text-xs text-slate-600 shrink-0">{exp.period}</span>
              </div>
              <p className="text-xs text-slate-500 mb-1">{exp.location}</p>
              <ul className="list-disc list-outside ml-4 space-y-0.5 text-slate-800">
                {exp.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {earlierExperience.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-slate-200 break-inside-avoid">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Earlier Customer & Operational Roles
            </h3>
            <ul className="space-y-0.5 text-xs text-slate-700">
              {earlierExperience.map((exp) => (
                <li key={exp.id}>
                  <span className="font-semibold text-slate-900">
                    {exp.role}, {exp.company}
                  </span>{' '}
                  <span className="text-slate-500">({exp.period})</span> — {exp.summary}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mb-4 break-inside-avoid">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Education & Qualifications
        </h2>
        <div className="space-y-1.5">
          {education.map((edu, idx) => (
            <div key={idx}>
              <div className="flex justify-between items-baseline gap-2">
                <span className="font-bold text-slate-900">{edu.degree}</span>
                <span className="text-xs text-slate-600 shrink-0">{edu.year}</span>
              </div>
              <div className="text-xs text-slate-700">
                {edu.school}
                {edu.note ? ` — ${edu.note}` : ''}
              </div>
              {edu.modules && edu.modules.length > 0 && (
                <div className="mt-1 grid grid-cols-3 gap-3 text-[11px] text-slate-600 leading-snug">
                  {edu.modules.map((group) => (
                    <div key={group.label}>
                      <span className="font-semibold text-slate-700">{group.label}:</span>{' '}
                      {group.items.join(', ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mb-3 break-inside-avoid">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Technical Skills
        </h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          {skills.map((cat) => (
            <div key={cat.name}>
              <h3 className="font-bold text-slate-800 text-xs mb-0.5">{cat.name}</h3>
              <p className="text-xs text-slate-700 leading-snug">
                {cat.items.map((item) => item.name).join(' • ')}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-1.5 pt-1.5 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-0.5 text-xs text-slate-700">
          <span>
            <strong className="text-slate-800">Clearances:</strong>{' '}
            {clearances.map((c) => c.label).join(' • ')}
          </span>
          <span>
            <strong className="text-slate-800">Languages:</strong>{' '}
            {languages.map((l) => `${l.name} (${l.proficiency})`).join(' • ')}
          </span>
        </div>
      </section>

      {funFacts.length > 0 && (
        <section className="pt-2 border-t border-slate-200 break-inside-avoid">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
            Interests & Additional Details
          </h2>
          <p className="text-xs text-slate-700">
            {funFacts
              .slice(0, 4)
              .map((f) => f.replace(/\s*\(including the Imperial Navy Vulture Gunship on the desk!?\)/i, ''))
              .join(' • ')}
          </p>
        </section>
      )}
    </div>
  );
};
