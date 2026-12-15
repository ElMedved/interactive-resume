/**
 * Structured Resume & Desk Configuration — Jack Thomas Myers
 * ----------------------------------------------------------
 * Tailored for DevOps Engineer roles.
 * Edit email / github / linkedin below when ready to publish.
 */

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
  tech: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  tech: string[];
  demoType?: 'subnet-calc' | 'k8s-sim' | 'pipeline' | 'none';
  liveUrl?: string;
  repoUrl?: string;
  year: string;
}

export interface SkillCategory {
  name: string;
  color: string;
  items: { name: string }[];
}

export interface CredentialItem {
  label: string;
  detail?: string;
}

export interface LanguageItem {
  name: string;
  proficiency: string;
}

export interface ResumeData {
  profile: {
    name: string;
    title: string;
    location: string;
    availability: string;
    bio: string;
    funFacts: string[];
    email: string;
    github: string;
    linkedin: string;
    website: string;
  };
  experience: ExperienceItem[];
  education: {
    degree: string;
    school: string;
    year: string;
    note: string;
    modules?: { label: string; items: string[] }[];
  }[];
  projects: ProjectItem[];
  skills: SkillCategory[];
  clearances: CredentialItem[];
  languages: LanguageItem[];
  duckQuotes: string[];
  coffeeStats: {
    favoriteDrink: string;
    cupsToday: number;
    currentHyperfixation: string;
  };
}

export const RESUME_DATA: ResumeData = {
  profile: {
    name: 'Jack Thomas Myers',
    title: 'DevOps Engineer | Cloud, CI/CD & Networking',
    location: 'Sheffield, UK',
    availability: 'Police NPPV3 & SC Cleared • Full UK Driving Licence',
    bio: 'DevOps Engineer with a First Class Honours degree in Computer Networks and 5+ years of experience across security-critical cloud environments, Azure DevOps, and 2nd/3rd line infrastructure support. Day-to-day I build CI/CD release pipelines, automate repetitive operational work with PowerShell, Bash, and Python, manage Azure cloud infrastructure, and look after SQL Server and live customer deployments.',
    funFacts: [
      'Paint Warhammer 40k miniatures (including the Imperial Navy Vulture Gunship on the desk) and play tabletop, board, and video games',
      'Qualified cricket umpire and keen outdoor sports fan',
      'Read a fair bit - mostly history, current affairs, and sci-fi',
      'Speak conversational German, plus basic Spanish and a bit of self-taught Russian',
      'Once scored 100% on a Thorntons mystery shop and earned a Screwfix customer service bonus',
    ],
    email: 'cv@jackmyers.uk',
    github: 'https://github.com/ElMedved',
    linkedin: 'https://www.linkedin.com/in/jack-myers-767ba07b/',
    website: 'https://cv.jackmyers.uk',
  },

  experience: [
    {
      id: 'exp-synectics-devops',
      role: 'DevOps Engineer',
      company: 'Synectics',
      period: 'July 2026 — Present',
      location: 'UK',
      summary:
        'Looking after CI/CD release automation, Azure cloud infrastructure, and automated test pipelines across ~25 cloud customers and major on-prem public-space deployments.',
      highlights: [
        'Building an automated end-to-end test pipeline (the VM deployment stages are live, with physical-rig and Ranorex integration underway) - pulls master builds, deploys across a 3-VM setup (Application, Processing, and Storage nodes), reimages 2 physical rigs (Client and Display Wall), and runs automated checks',
        'Building automated documentation deployment pipelines and moving legacy PDFs into structured Global Support Portal articles so the AI chatbot search can actually find them',
        'Managing Azure infrastructure (VMs, App Services, Entra ID, Storage), networking, and security hardening across ~25 cloud customer environments and a flagship Azure project',
        'Automating routine provisioning, SQL Server admin, and support tasks with PowerShell, Bash, and Python alongside App Insights and Grafana monitoring',
      ],
      tech: [
        'Azure DevOps',
        'CI/CD',
        'Azure Cloud',
        'Ranorex',
        'Hyper-V',
        'PowerShell / Python',
        'SQL Server',
        'App Insights / Grafana',
      ],
    },
    {
      id: 'exp-synectics-support',
      role: 'Development and Cloud Support Engineer',
      company: 'Synectics',
      period: 'May 2023 — July 2026',
      location: 'UK',
      summary:
        '2nd/3rd line technical support across ~25 Azure cloud customers and major on-prem public-space CCTV deployments, working with developers on root-cause analysis and escalations.',
      highlights: [
        'Recovered a major UK public-sector CCTV deployment after a failed Hyper-V failover wiped out the primary Server VM with no current site backup - restored an older investigation backup to get them back up quickly, imaged the second host with DMDE to pull back the lost VHDX, and restored the live database with minimal data loss',
        'Reverse-engineered an unmaintained 3rd-party DVR integration to work out why video exports were failing, traced it to a 16-bit integer overflow (>65,535) on stream IDs, and helped the site remap their stream and camera numbering',
        'Led a mobile-first overhaul of the Global Support Portal (replacing a very dated 2012 theme) with Marketing for a major rebrand, which went down well with both support and marketing',
        'Handled bug triage and work items in Azure DevOps, looked after Zendesk and 3rd-party support/file tools, and kept the Knowledge Base up to date',
      ],
      tech: ['Azure DevOps', 'Hyper-V', 'DMDE Data Recovery', 'Windows Server', 'Zendesk', 'RCA'],
    },
    {
      id: 'exp-nhs',
      role: '2nd Line IT Support Engineer',
      company: 'Sheffield Teaching Hospitals NHS Foundation Trust',
      period: 'September 2021 — April 2023',
      location: 'Sheffield, UK',
      summary:
        'On-site 2nd line infrastructure and endpoint support across an ~17,000-user hospital trust, working to tight SLA timeframes.',
      highlights: [
        'Closed ~20 escalated 2nd-line tickets a week by phone, email, and in person across an ~17,000-user trust',
        'Picked up high-priority clinical and operational calls across hospital teams when things needed sorting quickly',
        'Troubleshot hardware and software faults across trust endpoints and managed users/devices in Active Directory',
        'Installed new clinical and office kit and securely decommissioned old hardware',
      ],
      tech: ['Active Directory', 'Networking', 'Windows', 'SLA Management'],
    },
    {
      id: 'exp-shu-ta',
      role: 'Teaching Assistant (Arduino & Embedded Systems)',
      company: 'Sheffield Hallam University',
      period: 'January 2021 — September 2021',
      location: 'Sheffield',
      summary:
        'Assisted lecturers teaching Arduino programming and electronics to first-year students.',
      highlights: [
        'Troubleshot student circuits and C/Arduino programs collaboratively during lab sessions',
        'Provided 1-on-1 guidance to students requiring additional technical support',
      ],
      tech: ['Arduino', 'C/C++', 'Hardware Debugging'],
    },
    {
      id: 'exp-screwfix',
      role: 'Service Assistant',
      company: 'Screwfix',
      period: 'August 2019 — September 2021',
      location: 'Sheffield',
      summary:
        'Engaged with customers, delivered product-knowledge advice, and operated warehouse & till systems.',
      highlights: [
        'Handled customer complaints and processed refunds to ensure positive resolutions',
        'Operated tills and warehouse equipment alongside colleagues to meet customer needs',
        'Awarded a customer service bonus for consistently high service standards',
      ],
      tech: ['Customer Service', 'Warehouse Ops'],
    },
    {
      id: 'exp-thorntons',
      role: 'Senior Sales Assistant / Key Holder',
      company: 'Thorntons',
      period: 'July 2014 — August 2019',
      location: 'Sheffield',
      summary:
        'Key holder & Duty Manager responsible for store opening/closing, staff training, banking procedures, and external sales.',
      highlights: [
        'Trained new employees and temporary staff; achieved 100% on mystery shop evaluations',
        'Managed cash handling, till cashing-up, and strict end-of-day banking procedures',
        'Handled stock replenishment, visual merchandising, deliveries, and customer enquiries/complaints',
        'Organised external sales including customer site visits, stock management, and managing a small team',
      ],
      tech: ['Team Leadership', 'Training', 'Operations'],
    },
    {
      id: 'exp-amrc',
      role: 'Work Experience',
      company: 'AMRC',
      period: 'June 2010 — July 2010',
      location: 'Sheffield',
      summary:
        'Assisted in producing experimental parts using precision measuring equipment and manual workshop tools.',
      highlights: [
        'Used vernier calipers, micrometers, and various precision gauges',
        'Assisted in experimental part production using manual files and tapping tools, plus warehousing/picking',
      ],
      tech: ['Precision Measurement', 'Workshop Tools'],
    },
  ],

  education: [
    {
      degree: 'BSc (Hons) Computer Networks — First Class Honours',
      school: 'Sheffield Hallam University',
      year: '2019 — 2023',
      note: 'Final Year Project: Kubernetes as an alternative to Virtual Machines.',
      modules: [
        {
          label: 'Final Year',
          items: [
            'Enterprise Applications Management',
            'Network Design & Management',
            'Network Security',
            'Data Storage',
          ],
        },
        {
          label: 'Year 2',
          items: [
            'Database Admin & Security',
            'Enterprise Networks',
            'Network Server Management & Config',
            'Web App Development',
          ],
        },
        {
          label: 'Year 1',
          items: [
            'Computer Systems & Architecture',
            'Information Security',
            'Network Fundamentals & Routing',
            'Programming Fundamentals',
          ],
        },
      ],
    },
    {
      degree: 'Computing Access to HE',
      school: 'Sheffield City College',
      year: '2018 — 2019',
      note: 'Foundation in computing and software fundamentals.',
    },
  ],

  projects: [
    {
      id: 'proj-pipeline',
      title: 'Automated Multi-VM E2E Test & Release Pipeline',
      tagline: 'Multi-VM Deployment, Physical Rig Reimaging & Ranorex Gate',
      description:
        'Interactive simulation of a hardware-in-the-loop Azure DevOps pipeline - pulls master builds, deploys across 3 VMs (Application, Processing, and Storage nodes), reimages physical Client and Display Wall rigs, runs Ranorex E2E checks, and rolls back VM snapshots if anything regresses.',
      tech: ['Azure DevOps', 'Ranorex', 'Hyper-V', 'PowerShell'],
      demoType: 'pipeline',
      year: '2026',
    },
    {
      id: 'proj-subnet',
      title: 'IPv4 Subnet & CIDR Diagnostic Tool',
      tagline: 'Interactive Network & Azure VNet Calculator',
      description:
        'Built for quick subnetting across cloud and on-prem networks - works out network/broadcast addresses, usable host ranges, RFC 1918 scope, and a live 32-bit binary network/host split.',
      tech: ['TypeScript', 'Computer Networks', 'CIDR / IPv4', 'React'],
      demoType: 'subnet-calc',
      year: '2026',
    },
    {
      id: 'proj-k8s',
      title: 'Kubernetes vs. VMs Investigation',
      tagline: 'First Class Honours Final Year Research Project',
      description:
        'My First Class Honours final-year project comparing Kubernetes container orchestration against traditional Virtual Machines for enterprise workloads - mainly looking at resource efficiency, scaling, and network architecture.',
      tech: ['Kubernetes', 'Docker', 'Virtualization', 'Computer Networks'],
      demoType: 'k8s-sim',
      year: '2023',
    },
    {
      id: 'proj-arduino',
      title: 'Arduino Lab & Circuit Mentorship',
      tagline: 'Embedded Programming & Hardware Troubleshooting',
      description:
        'Guided first-year university students through microcontroller programming, breadboard wiring, and live hardware debugging.',
      tech: ['Arduino', 'C/C++', 'Hardware Debugging'],
      demoType: 'none',
      year: '2021',
    },
  ],

  skills: [
    {
      name: 'Cloud, DevOps & CI/CD',
      color: '#d98a4e',
      items: [
        { name: 'Azure DevOps & Release Pipelines' },
        { name: 'Azure (VMs, App Services, Entra ID)' },
        { name: 'Docker & Kubernetes' },
        { name: 'Ranorex E2E & Hardware Test Gates' },
      ],
    },
    {
      name: 'Networks & Infrastructure',
      color: '#5c8c67',
      items: [
        { name: 'Computer Networks & Security' },
        { name: 'Azure VNet, CIDR & Firewalls' },
        { name: 'Windows Server & Active Directory' },
        { name: 'Hyper-V Failover & Clustering' },
      ],
    },
    {
      name: 'Automation & Data',
      color: '#c98a2c',
      items: [
        { name: 'PowerShell / Bash / Python' },
        { name: 'SQL Server & Data Recovery' },
        { name: 'Monitoring (App Insights / Grafana)' },
        { name: 'API Integration & Reverse Eng.' },
      ],
    },
    {
      name: 'Systems & Delivery',
      color: '#9e4738',
      items: [
        { name: 'Production RCA & 2nd/3rd Line Ops' },
        { name: 'Enterprise & Public Sector Support' },
        { name: 'Global Support Portal & Docs' },
        { name: 'Stakeholder & 3rd-Party Comms' },
      ],
    },
  ],

  clearances: [
    { label: 'Police NPPV3', detail: 'Non-Police Personnel Vetting Level 3' },
    { label: 'SC Clearance', detail: 'UK Security Check' },
    { label: 'Full UK Driving Licence' },
  ],

  languages: [
    { name: 'English', proficiency: 'Native' },
    { name: 'German', proficiency: 'Conversational' },
    { name: 'Spanish', proficiency: 'Basic' },
    { name: 'Russian', proficiency: 'Basic' },
  ],

  duckQuotes: [
    '"Okay, start from the top. What actually changed since it last worked?"',
    '"Did you save the file, or are you debugging yesterday\'s build?"',
    '"Check if the VPN is on before you blame the firewall."',
    '"Read the actual error message, not just the red bit at the bottom."',
    '"Before you rewrite the whole script, check the quotes and trailing spaces."',
    '"Wait, why is that pipeline running on a Friday afternoon?"',
    '"Are you sure you\'re looking at staging and not prod?"',
    '"Step away for five minutes and make a brew. You\'ll spot it immediately."',
  ],

  coffeeStats: {
    favoriteDrink: 'Flat White (Double Shot, AeroPress-brewed)',
    cupsToday: 3,
    currentHyperfixation: 'Azure DevOps pipelines, Kubernetes & automation',
  },
};
