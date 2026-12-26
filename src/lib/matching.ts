export interface CvFacts {
  skills: string[];
  seniority: string;
  regions: string[];
  years: number;
}

export function matchScore(job: any, facts: CvFacts): number {
  if (!facts.skills?.length) return 0;
  const hay = `${job.title} ${job.category} ${job.description}`.toLowerCase();
  const skills = facts.skills.map(s => s.toLowerCase()).filter(Boolean);
  const hits = skills.filter(s => hay.includes(s)).length;
  const ratio = hits / skills.length;

  // Region match
  const regions = (job.regions || []) as string[];
  const regionMatch = regions.includes('WFA') || regions.some(r => facts.regions?.includes(r));

  // Seniority match
  const senMatch = job.seniority === facts.seniority;

  // Weighted score
  let score = ratio * 0.6;
  if (regionMatch) score += 0.25;
  if (senMatch) score += 0.15;

  return Math.min(1, score);
}

export function isStrongMatch(job: any, facts: CvFacts): boolean {
  const score = matchScore(job, facts);
  const hay = `${job.title} ${job.category} ${job.description}`.toLowerCase();
  const skillHits = (facts.skills || []).filter(s => hay.includes(s.toLowerCase())).length;
  const regionMatch = (job.regions || []).includes('WFA')
    || (job.regions || []).some((r: string) => facts.regions?.includes(r));
  return score >= 0.6 && skillHits >= 2 && regionMatch;
}
