import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  ExternalLink,
  Printer,
  X,
} from 'lucide-react';
import { RESUME_DATA } from '../data/resumeData';
import { THOUGHTS_FOR_THE_DAY, type ThemeId } from '../data/themes';
import type { InteractiveObjectId } from './IsometricDeskScene';
import { K8sSimDemo } from './demos/K8sSimDemo';
import { PipelineDemo } from './demos/PipelineDemo';
import { SubnetCalcDemo } from './demos/SubnetCalcDemo';
import { TerminalModal } from './demos/TerminalModal';
import { VultureInspector } from './demos/VultureInspector';
import { copyTextSafe } from '../utils/clipboard';
import { soundEngine } from '../utils/soundEngine';

interface DeskModalProps {
  activeId: InteractiveObjectId | null;
  theme: ThemeId;
  plantWatered: number;
  onWaterPlant: () => void;
  onClose: () => void;
  onSelectModal: (id: InteractiveObjectId) => void;
}

const PAPER_MODALS: Set<InteractiveObjectId> = new Set([
  'experience',
  'education',
  'skills',
  'about',
  'contact',
]);

const MODAL_LABELS: Partial<Record<InteractiveObjectId, string>> = {
  projects: 'Projects & Interactive Demos',
  terminal: 'Interactive Terminal',
  experience: 'Work Experience',
  education: 'Education & University',
  skills: 'Technical Skills & Credentials',
  about: 'About Jack Thomas Myers',
  vulture: 'Imperial Navy Vulture Gunship 3D Inspector',
  contact: 'Contact & Classic PDF Export',
};

export const DeskModal: React.FC<DeskModalProps> = ({
  activeId,
  theme,
  plantWatered,
  onWaterPlant,
  onClose,
  onSelectModal,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [thoughtOffset, setThoughtOffset] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!activeId) {
      prevFocusRef.current?.focus();
      prevFocusRef.current = null;
      return;
    }

    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const rafId = requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeId]);

  if (!activeId) return null;

  const modalSeed = activeId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const currentThought =
    THOUGHTS_FOR_THE_DAY[(modalSeed + thoughtOffset) % THOUGHTS_FOR_THE_DAY.length];

  const isPaper = PAPER_MODALS.has(activeId);

  const copyEmail = () => {
    void copyTextSafe(RESUME_DATA.profile.email);
    soundEngine.playChime();
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1600);
  };

  const renderContent = () => {
    switch (activeId) {
      case 'projects':
        return (
          <div className="space-y-4 sm:space-y-5">
            <div className="border-b border-[#2e2924] pb-3 pr-9">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#d98a4e]">
                01 / Main Display
              </span>
              <h2 className="font-serif-display text-2xl sm:text-3xl text-[#f5efe6] mt-0.5">
                Projects & Interactive Demos
              </h2>
            </div>

            <div className="space-y-4">
              {RESUME_DATA.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-sm bg-[#1d1a17] border border-[#2e2924] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <h3 className="font-semibold text-[#f5efe6]">{proj.title}</h3>
                        <span className="font-mono-tech text-[11px] text-[#8c8376]">
                          {proj.year}
                        </span>
                      </div>
                      <p className="font-mono-tech text-xs text-[#d98a4e] mt-0.5">
                        {proj.tagline}
                      </p>
                    </div>
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-sm border border-[#332d27] hover:border-[#52483e] text-[#a89f91] hover:text-[#f5efe6] transition"
                        title="Live site"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  <p className="text-sm text-[#c7bfb3] mt-2 leading-relaxed">
                    {proj.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {proj.tech.map((t) => (
                      <span
                        key={t}
                        className="font-mono-tech text-[11px] px-2 py-0.5 rounded-sm bg-[#26221e] text-[#b8afa2] border border-[#352f29]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  {proj.demoType === 'pipeline' && <PipelineDemo />}
                  {proj.demoType === 'subnet-calc' && <SubnetCalcDemo />}
                  {proj.demoType === 'k8s-sim' && <K8sSimDemo />}
                </div>
              ))}
            </div>
          </div>
        );

      case 'terminal':
        return (
          <div className="space-y-4">
            <div className="border-b border-[#2e2924] pb-3 pr-9">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#7ab087]">
                02 / Vertical Display
              </span>
              <h2 className="font-serif-display text-2xl sm:text-3xl text-[#f5efe6] mt-0.5">
                Resume Terminal
              </h2>
              <p className="text-xs text-[#8c8376] mt-1 font-mono-tech">
                Try: help, subnet 10.24.1.64/26, ping, nslookup, k8s, clearances, quack
              </p>
            </div>
            <TerminalModal />
          </div>
        );

      case 'experience':
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between border-b border-[#d6cbbd] pb-3 pr-9 gap-3">
              <div>
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9a4d24]">
                  03 / Field Notebook
                </span>
                <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1c1917] mt-0.5">
                  Work Experience
                </h2>
              </div>
              <button
                onClick={() => onSelectModal('education')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#ede6d8] text-[#1c1917] hover:bg-[#e4dac9] border border-[#cfc3b2] transition cursor-pointer"
              >
                Degree & Education →
              </button>
            </div>

            <div className="space-y-5">
              {RESUME_DATA.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="border-l-2 border-[#c9bba8] pl-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold text-[#1c1917]">
                      {exp.role}{' '}
                      <span className="font-normal text-[#786e62]">— {exp.company}</span>
                    </h3>
                    <span className="font-mono-tech text-xs text-[#6b6257]">
                      {exp.period}
                    </span>
                  </div>
                  <p className="font-mono-tech text-[11px] text-[#857a6c]">
                    {exp.location}
                  </p>
                  <p className="text-sm text-[#3b352e] leading-relaxed">{exp.summary}</p>
                  <ul className="space-y-1 text-sm text-[#2e2924] list-disc list-inside pt-0.5">
                    {exp.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {exp.tech.map((t) => (
                      <span
                        key={t}
                        className="font-mono-tech text-[10px] px-2 py-0.5 rounded-sm bg-[#ebe3d5] text-[#4a4238] border border-[#d6cbbd]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'education':
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between border-b border-[#d6cbbd] pb-3 pr-9 gap-3">
              <div>
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9a4d24]">
                  04 / Wall Certificate
                </span>
                <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1c1917] mt-0.5">
                  Education & Modules
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onSelectModal('projects')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#1c1917] text-[#f5efe6] hover:bg-[#332d27] transition cursor-pointer"
                >
                  K8s Final Year Project →
                </button>
                <button
                  onClick={() => onSelectModal('experience')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#ede6d8] text-[#1c1917] hover:bg-[#e4dac9] border border-[#cfc3b2] transition cursor-pointer"
                >
                  Work Experience →
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {RESUME_DATA.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-4 space-y-2.5"
                >
                  <div>
                    <div className="flex flex-wrap justify-between items-baseline gap-2">
                      <h3 className="font-semibold text-[#1c1917] text-base">
                        {edu.degree}
                      </h3>
                      <span className="font-mono-tech text-xs text-[#6b6257] shrink-0">
                        {edu.year}
                      </span>
                    </div>
                    <p className="font-mono-tech text-xs text-[#9a4d24] mt-0.5">
                      {edu.school}
                    </p>
                  </div>

                  {edu.note && (
                    <p className="text-sm text-[#2e2924] leading-relaxed">
                      {edu.note}
                    </p>
                  )}

                  {edu.modules && edu.modules.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5 border-t border-[#d6cbbd]">
                      {edu.modules.map((group) => (
                        <div key={group.label}>
                          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9a4d24] mb-1">
                            {group.label}
                          </div>
                          <ul className="space-y-0.5 text-xs text-[#3b352e] leading-snug">
                            {group.items.map((mod) => (
                              <li key={mod}>• {mod}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case 'skills':
        return (
          <div className="space-y-5">
            <div className="border-b border-[#d6cbbd] pb-3 pr-9">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9a4d24]">
                05 / Wall Index Cards
              </span>
              <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1c1917] mt-0.5">
                Technical Stack & Credentials
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {RESUME_DATA.skills.map((cat) => (
                <div
                  key={cat.name}
                  className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-4"
                  style={{ borderTopWidth: '3px', borderTopColor: cat.color }}
                >
                  <h3 className="text-sm font-semibold text-[#1c1917] mb-3">
                    {cat.name}
                  </h3>
                  <ul className="space-y-2">
                    {cat.items.map((skill) => (
                      <li
                        key={skill.name}
                        className="text-xs text-[#2e2924] flex items-center gap-2 border-b border-[#dfd6c7] pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{skill.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-3.5">
                <h3 className="font-mono-tech text-[11px] uppercase tracking-wider text-[#6b6257] mb-2">
                  Active Clearances & Vetting
                </h3>
                <ul className="space-y-1.5">
                  {RESUME_DATA.clearances.map((c) => (
                    <li
                      key={c.label}
                      className="flex items-baseline justify-between gap-3 text-xs text-[#2e2924]"
                    >
                      <span className="font-medium text-[#1c1917] shrink-0">{c.label}</span>
                      {c.detail && (
                        <span className="font-mono-tech text-[10px] text-[#6b6257] text-right">
                          {c.detail}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-3.5">
                <h3 className="font-mono-tech text-[11px] uppercase tracking-wider text-[#6b6257] mb-2">
                  Languages
                </h3>
                <div className="flex flex-wrap gap-2">
                  {RESUME_DATA.languages.map((lang) => (
                    <div
                      key={lang.name}
                      className="rounded-sm bg-[#f6f1e7] border border-[#d6cbbd] px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium text-[#1c1917]">{lang.name}</span>{' '}
                      <span className="font-mono-tech text-[10px] text-[#786e62]">
                        · {lang.proficiency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'about':
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between border-b border-[#d6cbbd] pb-3 pr-9 gap-3">
              <div>
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#3f6b4b]">
                  06 / Studio Notes
                </span>
                <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1c1917] mt-0.5">
                  About {RESUME_DATA.profile.name}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onSelectModal('vulture')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#1c1917] text-[#f5efe6] hover:bg-[#332d27] transition cursor-pointer"
                >
                  Inspect 3D Vulture →
                </button>
                <button
                  onClick={onWaterPlant}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#e3ece5] text-[#294d33] hover:bg-[#d4e3d7] border border-[#b4cbb9] transition cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Water 3D Plant{plantWatered > 0 ? ` (${plantWatered})` : ''}
                </button>
              </div>
            </div>

            <div className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-4 space-y-2.5">
              <div className="font-mono-tech text-xs text-[#6b6257]">
                {RESUME_DATA.profile.location} · {RESUME_DATA.profile.availability}
              </div>
              <p className="text-sm text-[#2e2924] leading-relaxed">
                {RESUME_DATA.profile.bio}
              </p>
            </div>

            <div>
              <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#6b6257] mb-2">
                Outside of Work
              </h3>
              <ul className="space-y-1.5">
                {RESUME_DATA.profile.funFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-[#3b352e] border-l-2 border-[#c9bba8] pl-3 py-0.5"
                  >
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'vulture':
        return <VultureInspector onOpenAbout={() => onSelectModal('about')} />;

      case 'contact':
        return (
          <div className="space-y-5">
            <div className="border-b border-[#d6cbbd] pb-3 pr-9">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9a4d24]">
                07 / Contact & Print
              </span>
              <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1c1917] mt-0.5">
                Get in Touch
              </h2>
            </div>

            <p className="text-sm text-[#3b352e] leading-relaxed">
              Open to DevOps, Cloud Infrastructure, and Site Reliability roles. Reach out directly or export a clean, classic PDF copy of my CV below.
            </p>

            <div className="rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#786e62]">
                  Email
                </div>
                <div className="text-sm font-medium text-[#1c1917] mt-0.5 break-all">
                  {RESUME_DATA.profile.email}
                </div>
              </div>
              <button
                onClick={copyEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-[#1c1917] text-[#f5efe6] hover:bg-[#332d27] transition cursor-pointer shrink-0"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedEmail ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div
              className={`grid gap-3 ${
                RESUME_DATA.profile.github && RESUME_DATA.profile.linkedin
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {RESUME_DATA.profile.github && (
                <a
                  href={RESUME_DATA.profile.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-3.5 hover:border-[#a89b89] transition text-sm font-medium text-[#1c1917]"
                >
                  <span>GitHub (@ElMedved)</span>
                  <ExternalLink className="w-4 h-4 text-[#6b6257]" />
                </a>
              )}
              {RESUME_DATA.profile.linkedin && (
                <a
                  href={RESUME_DATA.profile.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-sm bg-[#ede6d8] border border-[#d6cbbd] p-3.5 hover:border-[#a89b89] transition text-sm font-medium text-[#1c1917]"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-4 h-4 text-[#6b6257]" />
                </a>
              )}
            </div>

            <button
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-sm bg-[#1c1917] hover:bg-[#332d27] text-[#f5efe6] text-sm font-medium transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save Classic PDF
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 animate-fadeIn"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={MODAL_LABELS[activeId] ?? 'Resume details'}
        className={`relative w-full outline-none ${
          activeId === 'vulture' ? 'max-w-3xl' : 'max-w-2xl'
        } max-h-[88dvh] overflow-y-auto rounded-sm border shadow-2xl ${
          theme === 'winnt' || theme === 'blueprint' || theme === 'cogitator'
            ? 'pt-0 pb-4 px-4 sm:pb-6 sm:px-6'
            : 'p-4 sm:p-6'
        } ${
          isPaper
            ? 'bg-[#f6f1e7] border-[#cfc3b2] text-[#1c1917]'
            : 'bg-[#161412] border-[#332d27] text-[#ede7de]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {theme === 'winnt' ? (
          <div className="winnt-titlebar -mx-4 sm:-mx-6 mb-4 px-2.5 py-1 text-xs font-bold flex items-center justify-between gap-2 sticky top-0 z-10">
            <span className="truncate">
              {activeId.toUpperCase()}.EXE — Jack Thomas Myers
            </span>
            <button
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close modal"
              className="winnt-bevel w-5 h-5 flex items-center justify-center text-[11px] font-bold leading-none cursor-pointer shrink-0"
            >
              ×
            </button>
          </div>
        ) : theme === 'blueprint' ? (
          <div className="blueprint-chrome -mx-4 sm:-mx-6 mb-4 px-3.5 py-1.5 font-mono-tech text-[10px] tracking-wider flex items-center justify-between gap-2 sticky top-0 z-10">
            <span className="truncate">
              SCHEMATIC // {activeId.toUpperCase()}.DWG // SCALE 1:1
            </span>
            <button
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close modal"
              className="px-1.5 py-0.5 border border-[#255284] hover:bg-[#163256] text-[#e0f2fe] transition cursor-pointer shrink-0"
            >
              [ESC]
            </button>
          </div>
        ) : theme === 'cogitator' ? (
          <div className="cogitator-chrome -mx-4 sm:-mx-6 mb-4 px-3.5 py-1.5 font-mono-tech text-[10px] tracking-wider flex items-center justify-between gap-2 sticky top-0 z-10">
            <span className="inline-flex items-center gap-2 truncate">
              <span className="cogitator-seal w-2.5 h-2.5 rounded-full inline-block shrink-0" />
              <span className="truncate">
                ADEPTUS MECHANICUS // {activeId.toUpperCase()}.SLATE // M42
              </span>
            </span>
            <button
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close modal"
              className="px-1.5 py-0.5 border border-[#8a6c34] hover:bg-[#4a1915] text-[#f0e2c8] transition cursor-pointer shrink-0"
            >
              [DISMISS]
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-1.5 rounded-sm border transition cursor-pointer ${
              isPaper
                ? 'border-[#d6cbbd] text-[#6b6257] hover:text-[#1c1917] hover:bg-[#ebe3d5]'
                : 'border-[#332d27] text-[#8c8376] hover:text-[#f5efe6] hover:bg-[#24201c]'
            }`}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {renderContent()}
        {theme === 'cogitator' && (
          <div className="mt-5 pt-3 border-t border-[#785d2e] flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[#c2ad84]">
            <span>// MACHINE SPIRIT: APPEASED · NOOSPHERE: ONLINE</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setThoughtOffset((i) => (i + 1) % THOUGHTS_FOR_THE_DAY.length);
              }}
              title="Click for next Thought for the Day"
              className="text-left text-[#e6c667] hover:underline cursor-pointer"
            >
              THOUGHT FOR THE DAY: {currentThought}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
