import type { RegionTag } from './types';

export const REGIONS: { tag: RegionTag; label: string; emoji: string }[] = [
  { tag: 'WFA',      label: 'Work From Anywhere', emoji: '🌍' },
  { tag: 'EMEA',     label: 'Europe, Middle East & Africa', emoji: '🌍' },
  { tag: 'AMER',     label: 'The Americas', emoji: '🌎' },
  { tag: 'APAC',     label: 'Asia-Pacific', emoji: '🌏' },
  { tag: 'NAM',      label: 'North America (US & Canada)', emoji: '🇺🇸' },
  { tag: 'LATAM',    label: 'Latin America', emoji: '🌎' },
  { tag: 'EU/UK',    label: 'European Union & UK', emoji: '🇪🇺' },
  { tag: 'US-Only',  label: 'United States Only', emoji: '🇺🇸' },
  { tag: 'MEA/SSA',  label: 'Middle East & Africa / Sub-Saharan Africa', emoji: '🌍' },
  { tag: 'UTC/EOR',  label: 'Timezone-Specific / Employer of Record', emoji: '🕐' },
];

export const CATEGORIES = [
  'Technology & Engineering',
  'Design & Creative',
  'Product & Project Management',
  'Marketing & Content',
  'Sales & Business Development',
  'Customer Support & Operations',
  'Finance, Accounting & Legal',
  'Human Resources & Recruiting',
  'Education, Healthcare & Specialized Fields',
];
