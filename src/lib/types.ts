export type RegionTag =
  | 'WFA' | 'EMEA' | 'AMER' | 'APAC' | 'NAM'
  | 'LATAM' | 'EU/UK' | 'US-Only' | 'MEA/SSA' | 'UTC/EOR';

export interface Job {
  id: string;
  title: string;
  company: string;
  companySlug?: string;
  location: string;
  regions: RegionTag[];
  seniority: 'Entry' | 'Mid-level' | 'Senior' | 'Unknown';
  yearsRequired: string;
  salary: string;
  category: string;
  description: string;
  url: string;
  source: string;
  postedAt: number; // ms UTC
  vacancies: string;
  isLegit: boolean;
  dedupeHash: string;
}

export interface UserDoc {
  uid: string;
  email: string;
  name?: string;
  photo?: string;
  subscription: { status: 'free' | 'pro' | 'dev'; until?: number };
  freeChecks: { usedThisMonth: number; lastMonth: string };
  devUnlocked?: boolean;
  cvFacts?: {
    skills: string[];
    seniority: string;
    regions: RegionTag[];
    years: number;
  };
  learningList?: any[];
  createdAt: number;
}
