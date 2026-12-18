import React from 'react';
import { RESUME_DATA } from '../data/resumeData';

interface PrintRole {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
}

const PRINT_ROLES: PrintRole[] = [
  {
    role: 'DevOps Engineer',
    company: 'Synectics',
    period: 'July 2026 - Present',
    location: 'UK',
    highlights: [
      'Manage Azure cloud infrastructure (Entra ID, VMs, App Services, Storage), networking, and security hardening across ~25 cloud customers, a flagship Azure deployment, and a major on-prem public-space estate.',
      'Automate provisioning, SQL Server administration, and routine operational work in PowerShell, Python, and Bash, paired with Grafana and Application Insights monitoring to catch issues early.',
      'Design and maintain automated end-to-end build, deployment, and test pipelines across virtualised environments and physical test hardware.',
      'Own documentation deployment pipelines and the migration of legacy product guides into structured Global Support Portal content to support AI search; also led a mobile-first overhaul of the portal with Marketing during a company rebrand.',
    ],
  },
  {
    role: 'Development and Cloud Support Engineer',
    company: 'Synectics',
    period: 'May 2023 - July 2026',
    location: 'UK',
    highlights: [
      'Provided 2nd/3rd-line support across cloud and on-prem customer estates, handling escalated incidents and root-cause investigations across core platforms and third-party integrations.',
      'Handled backup, failover, and disaster recovery operations, including live VM and database recovery for public-space deployments under tight downtime constraints.',
      'Administered customer-facing and internal SaaS platforms (Zendesk, files.com, 123formbuilder) and managed bug triage in Azure DevOps alongside the development team.',
    ],
  },
  {
    role: '2nd Line IT Support Engineer',
    company: 'Sheffield Teaching Hospitals NHS Foundation Trust',
    period: 'September 2021 - April 2023',
    location: 'Royal Hallamshire Hospital, Sheffield',
    highlights: [
      'Provided 2nd-line infrastructure and endpoint support across an ~17,000-user NHS trust, resolving ~20 escalated tickets a week within strict SLAs.',
      'Managed user access, application deployment, and device configurations via Active Directory, alongside hardware rollouts, decommissioning, and high-priority incident response across hospital sites.',
    ],
  },
  {
    role: 'Teaching Assistant (Arduino & Embedded Systems)',
    company: 'Sheffield Hallam University',
    period: 'January 2021 - September 2021',
    location: 'Sheffield',
    highlights: [
      'Supported lecturers teaching Arduino programming to first-year students, troubleshooting circuits and C/Arduino code collaboratively during lab sessions.',
    ],
  },
];

const PRINT_SKILLS: { name: string; items: string[] }[] = [
  {
    name: 'Cloud, SaaS & Identity',
    items: [
      'Microsoft Azure (Entra ID, VMs, App Services, Storage)',
      'Zendesk (Global Support Portal)',
      'files.com',
      '123formbuilder',
      'Active Directory',
      'WordPress',
    ],
  },
  {
    name: 'Automation & Scripting',
    items: [
      'Python',
      'PowerShell',
      'Bash',
      'Azure DevOps (Pipelines, CI/CD, Boards)',
      'C#',
      'SQL',
      'JavaScript',
      'HTML/CSS',
    ],
  },
  {
    name: 'Monitoring, Reliability & Recovery',
    items: [
      'Grafana',
      'Application Insights',
      'Root Cause Analysis (RCA)',
      'Backup & Failover',
      'Disaster Recovery (Hyper-V, DMDE)',
    ],
  },
  {
    name: 'Networking & Infrastructure',
    items: [
      'Computer Networks & Security',
      'Azure VNet, CIDR & Firewalls',
      'Windows Server',
      'Hyper-V',
      'Docker & Kubernetes',
      'SQL Server',
      'Storage Admin',
    ],
  },
];

const PRINT_INTERESTS = [
  'Paint Warhammer 40k miniatures and play tabletop, board, and video games',
  'Qualified cricket umpire and keen outdoor sports fan',
  'Read a fair bit - mostly history, current affairs, and sci-fi.',
];

export const PrintableResume: React.FC = () => {
  const { profile, education, clearances, languages } = RESUME_DATA;
  const cleanWebsite = profile.website.replace(/^https?:\/\//, '');
  const cleanGithub = profile.github.replace(/^https?:\/\//, '');
  const cleanLinkedin = profile.linkedin.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div className="hidden print:block bg-white text-slate-900 px-8 py-6 max-w-4xl mx-auto text-[13px] leading-snug">
      <header className="border-b-2 border-slate-800 pb-3 mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">{profile.name}</h1>
        <p className="text-sm font-semibold text-slate-700 mt-0.5">
          DevOps &amp; Platform Engineer | Cloud, Automation &amp; Networking
        </p>
        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-600 mt-1.5">
          <span>{profile.location}</span>
          <span>•</span>
          <span>{profile.availability}</span>
        </div>
        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-600 mt-0.5">
          {profile.email && <span>{profile.email}</span>}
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
        <p className="text-slate-800 leading-relaxed">
          DevOps and infrastructure engineer with a First Class Honours degree in Computer Networks
          and 5+ years of experience across security-sensitive cloud environments, SaaS
          administration, and enterprise IT support. Day-to-day work centres on keeping platforms
          secure, monitored, and reliable - managing Azure infrastructure and identity, hardening
          customer estates, automating operational work in Python, PowerShell, and Bash, and
          stepping in when recovery or root-cause investigation is needed. Police NPPV3 and SC
          cleared, and used to working cleanly within strict compliance and SLA boundaries.
        </p>
      </section>

      <section className="mb-4">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          Technical &amp; Engineering Experience
        </h2>
        <div className="space-y-3">
          {PRINT_ROLES.map((exp) => (
            <div key={exp.role} className="break-inside-avoid">
              <div className="flex justify-between items-baseline gap-2">
                <h3 className="font-bold text-slate-900">
                  {exp.role} - <span className="font-semibold text-slate-700">{exp.company}</span>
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
      </section>

      <section className="mb-4 break-inside-avoid">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
          Earlier Roles
        </h2>
        <p className="text-xs text-slate-800 leading-relaxed">
          <strong className="text-slate-900">2014 - 2021:</strong> Customer-facing and supervisory
          roles at <strong className="text-slate-900">Screwfix</strong> (Service Assistant, 2019 -
          2021) and <strong className="text-slate-900">Thorntons</strong> (Senior Sales Assistant /
          Key Holder, 2014 - 2019) alongside returning to full-time education.
        </p>
      </section>

      <section className="mb-4 break-inside-avoid">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Education &amp; Qualifications
        </h2>
        <div className="space-y-2">
          {education.map((edu, idx) => (
            <div key={idx}>
              <div className="flex justify-between items-baseline gap-2">
                <span className="font-bold text-slate-900">
                  {edu.degree.replace(' — ', ' - ')}
                </span>
                <span className="text-xs text-slate-600 shrink-0">
                  {edu.year.replace(' — ', ' - ')}
                </span>
              </div>
              <div className="text-xs text-slate-700">
                {edu.school}
                {edu.note ? ` - ${edu.note}` : ''}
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
          {PRINT_SKILLS.map((cat) => (
            <div key={cat.name}>
              <h3 className="font-bold text-slate-800 text-xs mb-0.5">{cat.name}</h3>
              <p className="text-xs text-slate-700 leading-snug">{cat.items.join(' • ')}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-2 border-t border-slate-200 space-y-0.5 text-xs text-slate-700">
          <div>
            <strong className="text-slate-800">Clearances:</strong>{' '}
            {clearances.map((c) => c.label).join(' • ')}
          </div>
          <div>
            <strong className="text-slate-800">Languages:</strong>{' '}
            {languages.map((l) => `${l.name} (${l.proficiency})`).join(' • ')}
          </div>
        </div>
      </section>

      <section className="pt-2 border-t border-slate-200 break-inside-avoid">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
          Interests &amp; Additional Details
        </h2>
        <p className="text-xs text-slate-700">{PRINT_INTERESTS.join(' • ')}</p>
      </section>
    </div>
  );
};
