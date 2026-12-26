import type { Job, RegionTag } from './types';

const REGION_PATTERNS: [RegionTag, RegExp][] = [
  ['WFA', /worldwide|anywhere|global|remote\s*global/i],
  ['EMEA', /\bemea\b|europe.*middle\s*east.*africa/i],
  ['AMER', /\bamer\b|north\s*america.*south\s*america/i],
  ['APAC', /\bapac\b|asia[\s-]?pacific/i],
  ['NAM', /\bnam\b|north\s*america|usa?\s*(and|&)\s*canada/i],
  ['LATAM', /\blatam\b|latin\s*america|south\s*america/i],
  ['EU/UK', /\beu\b.*\buk\b|\bunited\s*kingdom\b.*\beurope\b|europe/i],
  ['US-Only', /\b(us|usa|united\s*states)\s*only\b|must\s*(be|reside).*us/i],
  ['MEA/SSA', /\bmea\b|sub[\s-]?saharan\s*africa|middle\s*east.*africa/i],
  ['UTC/EOR', /\butc\b|eor\b|employer\s*of\s*record|timezone\s*specific/i],
];

export function mapRegions(text: string, sourceTags?: string[]): RegionTag[] {
  const hay = `${text} ${(sourceTags || []).join(' ')}`.toLowerCase();
  const found = new Set<RegionTag>();
  for (const [tag, re] of REGION_PATTERNS) if (re.test(hay)) found.add(tag);
  if (found.size === 0) found.add('WFA');
  return Array.from(found);
}

export function detectSeniority(title: string): Job['seniority'] {
  const t = title.toLowerCase();
  if (/intern|junior|jr\b|entry[\s-]?level|graduate/.test(t)) return 'Entry';
  if (/senior|sr\.?\b|staff|principal|lead|head|director/.test(t)) return 'Senior';
  if (/mid[\s-]?level|intermediate/.test(t)) return 'Mid-level';
  return 'Mid-level';
}

export function detectYears(text: string): string {
  const m = text.match(/(\d+)\s*[-–]\s*(\d+)\s*years?/i);
  if (m) return `${m[1]}-${m[2]} yrs`;
  const m2 = text.match(/(\d+)\+?\s*years?/i);
  if (m2) return `${m2[1]}+ yrs`;
  return 'Not stated';
}

export function detectSalary(text: string): string {
  const m = text.match(/(\$|€|£|USD|EUR|GBP)\s?\d{2,3}[,.]?\d{0,3}[kKmM]?\s*(?:[-–]\s*(?:\$|€|£|USD|EUR|GBP)?\s?\d{2,3}[,.]?\d{0,3}[kKmM]?)?(?:\s*\/\s*y(?:ear|r))?/i);
  return m ? m[0].replace(/\s+/g, ' ').trim() : 'Not Disclosed';
}

export function detectCategory(title: string, desc: string): string {
  const t = `${title} ${desc}`.toLowerCase();
  if (/engineer|developer|devops|data\s*scien|software|frontend|backend|fullstack/.test(t)) return 'Technology & Engineering';
  if (/design|ux|ui\b|creative|brand|illustrat/.test(t)) return 'Design & Creative';
  if (/product\s*manager|project\s*manager|pm\b|scrum/.test(t)) return 'Product & Project Management';
  if (/marketing|content|seo|copywriter|growth/.test(t)) return 'Marketing & Content';
  if (/sales|business\s*development|account\s*exec/.test(t)) return 'Sales & Business Development';
  if (/support|customer\s*success|operations/.test(t)) return 'Customer Support & Operations';
  if (/finance|account|counsel|legal|paralegal/.test(t)) return 'Finance, Accounting & Legal';
  if (/recruiter|talent|human\s*resources|\bhr\b/.test(t)) return 'Human Resources & Recruiting';
  return 'Education, Healthcare & Specialized Fields';
}

export function isLikelyScam(text: string): boolean {
  return /commission[\s-]?only|unpaid|pay\s*to\s*apply|registration\s*fee|wire\s*transfer|send\s*money/i.test(text);
}

export function dedupeHash(j: { company: string; title: string; location: string }): string {
  const s = `${j.company}|${j.title}|${j.location}`.toLowerCase().replace(/\s+/g, ' ').trim();
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; }
  return Math.abs(h).toString(36);
}

export function normalizeJob(raw: any, source: string): Job {
  const title = raw.title || raw.job_title || '';
  const company = raw.company || raw.company_name || raw.companyName || 'Unknown';
  const location = raw.location || raw.candidate_required_location || raw.regions || 'Remote';
  const description = raw.description || raw.job_excerpt || raw.excerpt || '';
  const url = raw.url || raw.job_url || raw.link || raw.application_url || '';
  const postedAt = raw.pubDate ? new Date(raw.pubDate).getTime()
    : raw.publication_date ? new Date(raw.publication_date).getTime()
    : raw.epoch ? raw.epoch * 1000
    : raw.date ? new Date(raw.date).getTime()
    : Date.now();
  const salary = raw.salary || raw.salary_range || detectSalary(description);
  const regionSource = typeof location === 'string' ? location : '';
  return {
    id: dedupeHash({ company, title, location: regionSource }),
    title, company,
    companySlug: (company || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    location: regionSource,
    regions: mapRegions(`${regionSource} ${description}`, raw.tags ? [raw.tags].flat() : []),
    seniority: detectSeniority(title),
    yearsRequired: detectYears(description),
    salary: typeof salary === 'string' && salary ? salary : 'Not Disclosed',
    category: detectCategory(title, description),
    description: description.replace(/<[^>]+>/g, '').slice(0, 4000),
    url, source,
    postedAt: isNaN(postedAt) ? Date.now() : postedAt,
    vacancies: raw.vacancies ? String(raw.vacancies) : '— / Not stated',
    isLegit: !isLikelyScam(description),
    dedupeHash: dedupeHash({ company, title, location: regionSource }),
  };
}
