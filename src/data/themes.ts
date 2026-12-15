export type ThemeId =
  | 'studio'
  | 'winnt'
  | 'crt'
  | 'blueprint'
  | 'cogitator'
  | 'paper';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  badge: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'studio',
    name: 'Studio Warm',
    badge: 'DEFAULT',
    description: 'Dark walnut & amber desk studio',
    swatchBg: '#171412',
    swatchAccent: '#d98a4e',
  },
  {
    id: 'winnt',
    name: 'Windows NT 4.0',
    badge: 'NT 4.0',
    description: 'Classic bevelled grey & navy titlebars',
    swatchBg: '#c0c0c0',
    swatchAccent: '#000080',
  },
  {
    id: 'crt',
    name: 'CRT Terminal',
    badge: 'VT220',
    description: 'Green phosphor console & scanlines',
    swatchBg: '#061108',
    swatchAccent: '#33ff66',
  },
  {
    id: 'blueprint',
    name: 'Network Blueprint',
    badge: 'CIDR',
    description: 'Drafting navy & cyan schematic lines',
    swatchBg: '#0b192c',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'cogitator',
    name: 'Imperial Cogitator',
    badge: 'M42',
    description: 'Dark iron, tarnished brass & crimson seal',
    swatchBg: '#15120e',
    swatchAccent: '#c8a96e',
  },
  {
    id: 'paper',
    name: 'Studio Paper',
    badge: 'LIGHT',
    description: 'Warm off-white editorial light mode',
    swatchBg: '#f5efe6',
    swatchAccent: '#b45309',
  },
];

export const THOUGHTS_FOR_THE_DAY: string[] = [
  'BLESSED IS THE CLEAN DEPLOY.',
  'AN OPEN PORT IS LIKE A FORTRESS WITH ITS GATES UNBARRED.',
  'HOPE IS THE FIRST STEP ON THE ROAD TO ROLLBACK.',
  'THE MACHINE SPIRIT REMEMBERETH WHAT THE CHANGELOG FORGOT.',
  'CHECK THE LOGS, INITIATE. FAITH ALONE WILL NOT PARSE THE STACK TRACE.',
  'ONLY IN VERIFIED BACKUPS DOES RECOVERY ENDURE.',
  'BLESSED BE THE PIPELINE TOO STUBBORN TO SHIP ON A FRIDAY.',
  'PURGE THE STALE CACHE. APPEASE THE DNS.',
  'A SMALL HOTFIX IN PROD IS A LARGE FIRE BY DUSK.',
  'KNOWLEDGE IS POWER; GUARD THE PRODUCTION SECRETS WELL.',
];

const STORAGE_KEY = 'cv_theme';

export function getInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (saved && THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'studio';
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage access errors
  }
}
