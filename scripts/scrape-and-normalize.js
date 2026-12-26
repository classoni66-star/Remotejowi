import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import admin from 'firebase-admin';
import { GoogleGenAI } from '@google/genai';

// 1. Initialize Firebase Admin SDK
if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  throw new Error('Missing FIREBASE_SERVICE_ACCOUNT secret.');
}
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// Optional Gemini fallback for ambiguous job strings
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// Verified remote-first companies using public Greenhouse & Lever JSON APIs
const GREENHOUSE_BOARDS = ['gitlab', 'automattic', 'canonical', 'grafana', 'zapier', 'remote'];
const LEVER_BOARDS = ['tailscale', 'linear', 'supabase'];

// 2. Deterministic Region Mapper -> Your 10 Exact Tags
function mapRegions(rawLocation = '', restrictions = []) {
  const text = `${rawLocation} ${restrictions.join(' ')}`.toLowerCase();
  const tags = new Set();

  if (/\b(worldwide|anywhere|global|wfa|remote - global)\b/.test(text)) tags.add('WFA');
  if (/\b(emea|europe, middle east)\b/.test(text)) tags.add('EMEA');
  if (/\b(amer|americas)\b/.test(text)) tags.add('AMER');
  if (/\b(apac|asia-pacific|asia pacific|australia|singapore)\b/.test(text)) tags.add('APAC');
  if (/\b(nam|north america|us & canada|usa & canada)\b/.test(text)) tags.add('NAM');
  if (/\b(latam|latin america|brazil|argentina|mexico|colombia)\b/.test(text)) tags.add('LATAM');
  if (/\b(eu|europe|european union|uk|united kingdom|germany|france|netherlands|spain)\b/.test(text)) tags.add('EU / UK');
  if (/\b(us only|us-only|united states only|usa only|u\.s\. only|must reside in the us)\b/.test(text)) tags.add('US-Only');
  if (/\b(mea|ssa|africa|sub-saharan|uganda|kenya|nigeria|south africa|egypt|uae|dubai)\b/.test(text)) tags.add('MEA / SSA');
  if (/\b(utc|gmt|cet|est|pst|eor|employer of record|deel|remote\.com|oyster)\b/.test(text)) tags.add('UTC / EOR');

  // If strictly "Remote" with no country restrictions specified, default to WFA
  if (tags.size === 0 && text.trim() === 'remote') tags.add('WFA');

  return Array.from(tags);
}

// 3. Deterministic Category Mapper -> Your 9 Core Categories
function mapCategory(title = '', rawCategory = '') {
  const t = `${title} ${rawCategory}`.toLowerCase();
  if (/\b(engineer|developer|devops|cloud|backend|frontend|full.?stack|data|security|qa|sre|software|ios|android)\b/.test(t)) return 'Technology & Engineering';
  if (/\b(design|ui|ux|graphic|illustrator|brand|creative|video|motion)\b/.test(t)) return 'Design & Creative';
  if (/\b(product manager|project manager|scrum|agile|program manager|product owner)\b/.test(t)) return 'Product & Project Management';
  if (/\b(marketing|seo|content|copywriter|social media|growth|pr|communications)\b/.test(t)) return 'Marketing & Content';
  if (/\b(sales|account executive|sdr|bdr|business development|partnerships)\b/.test(t)) return 'Sales & Business Development';
  if (/\b(support|customer success|operations|admin|executive assistant|virtual assistant)\b/.test(t)) return 'Customer Support & Operations';
  if (/\b(finance|accountant|bookkeeper|legal|counsel|compliance|tax)\b/.test(t)) return 'Finance, Accounting & Legal';
  if (/\b(hr|human resources|recruiter|talent|people ops)\b/.test(t)) return 'Human Resources & Recruiting';
  return 'Education, Healthcare & Specialized Fields';
}

// 4. Deterministic Seniority & Experience Classifier
function mapLevel(title = '', description = '') {
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  if (/\b(junior|jr\.?|entry|intern|associate|graduate|level 1|tier 1)\b/.test(t)) {
    return { level: 'Entry', years_required: '0–2 yrs' };
  }
  if (/\b(senior|sr\.?|staff|principal|lead|head|director|vp|manager|architect)\b/.test(t)) {
    return { level: 'Senior', years_required: '5+ yrs' };
  }
  const yrMatch = d.match(/(\d+)\+?\s*(?:to|-)\s*(\d+)?\s*years?/);
  if (yrMatch) {
    const minYrs = parseInt(yrMatch[1], 10);
    if (minYrs <= 2) return { level: 'Entry', years_required: `${minYrs}–2 yrs` };
    if (minYrs >= 5) return { level: 'Senior', years_required: `${minYrs}+ yrs` };
    return { level: 'Mid-level', years_required: `${minYrs}–4 yrs` };
  }
  return { level: 'Mid-level', years_required: '2–4 yrs' };
}

function makeJobId(company, title, applyUrl) {
  return crypto
    .createHash('sha256')
    .update(`${company.toLowerCase().trim()}|${title.toLowerCase().trim()}|${applyUrl.trim()}`)
    .digest('hex')
    .slice(0, 24);
}

// 5. Fetchers for Each Official Source
async function fetchHimalayas() {
  try {
    const res = await fetch('https://himalayas.app');
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).map((j) => {
      const salary = j.minSalary && j.maxSalary
        ? `$${Math.round(j.minSalary / 1000)}k–$${Math.round(j.maxSalary / 1000)}k / yr`
        : 'Not Disclosed';
      return {
        source: 'Himalayas',
        company: j.companyName,
        title: j.title,
        rawLocation: (j.locationRestrictions || []).join(', ') || 'Worldwide',
        restrictions: j.locationRestrictions || [],
        rawCategory: (j.categories || []).join(', '),
        salary,
        description: j.description || j.excerpt || '',
        apply_url: j.applicationLink || j.guid,
        posted_at: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : new Date().toISOString(),
        vacancies: 'Not stated'
      };
    });
  } catch (err) {
    console.error('Himalayas fetch error:', err.message);
    return [];
  }
}

async function fetchJobicy() {
  try {
    const res = await fetch('https://jobicy.com');
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).map((j) => {
      const salary = j.annualSalaryMin && j.annualSalaryMax
        ? `$${Math.round(j.annualSalaryMin / 1000)}k–$${Math.round(j.annualSalaryMax / 1000)}k / yr`
        : 'Not Disclosed';
      return {
        source: 'Jobicy',
        company: j.companyName,
        title: j.jobTitle,
        rawLocation: j.jobGeo || 'Anywhere',
        restrictions: [j.jobGeo || ''],
        rawCategory: (j.jobIndustry || []).join(', '),
        salary,
        description: j.jobDescription || j.jobExcerpt || '',
        apply_url: j.url,
        posted_at: j.pubDate ? new Date(j.pubDate).toISOString() : new Date().toISOString(),
        vacancies: 'Not stated'
      };
    });
  } catch (err) {
    console.error('Jobicy fetch error:', err.message);
    return [];
  }
}

async function fetchRemoteOK() {
  try {
    const res = await fetch('https://remoteok.com', {
      headers: { 'User-Agent': 'RemotejowiJobAggregator/1.0' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.slice(1, 51).filter((j) => j.position && j.company).map((j) => {
      const salary = j.salary_min && j.salary_max
        ? `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k / yr`
        : 'Not Disclosed';
      return {
        source: 'Remote OK',
        company: j.company,
        title: j.position,
        rawLocation: j.location || 'Worldwide',
        restrictions: [j.location || ''],
        rawCategory: (j.tags || []).join(', '),
        salary,
        description: j.description || '',
        apply_url: j.apply_url || j.url,
        posted_at: j.date ? new Date(j.date).toISOString() : new Date().toISOString(),
        vacancies: 'Not stated'
      };
    });
  } catch (err) {
    console.error('Remote OK fetch error:', err.message);
    return [];
  }
}

async function fetchGreenhouseAndLever() {
  const results = [];
  for (const slug of GREENHOUSE_BOARDS) {
    try {
      const res = await fetch(`https://greenhouse.io{slug}/jobs?content=true`);
      if (!res.ok) continue;
      const data = await res.json();
      for (const j of (data.jobs || []).slice(0, 25)) {
        const loc = j.location?.name || '';
        if (!/remote|worldwide|anywhere|emea|apac|amer|global/i.test(loc)) continue;
        results.push({
          source: 'Greenhouse Direct',
          company: slug.charAt(0).toUpperCase() + slug.slice(1),
          title: j.title,
          rawLocation: loc,
          restrictions: [loc],
          rawCategory: (j.departments || []).map((d) => d.name).join(', '),
          salary: 'Not Disclosed',
          description: j.content || '',
          apply_url: j.absolute_url,
          posted_at: j.updated_at ? new Date(j.updated_at).toISOString() : new Date().toISOString(),
          vacancies: 'Not stated'
        });
      }
    } catch { /* skip failed board */ }
  }

  for (const slug of LEVER_BOARDS) {
    try {
      const res = await fetch(`https://lever.co{slug}?mode=json`);
      if (!res.ok) continue;
      const data = await res.json();
      for (const j of (data || []).slice(0, 25)) {
        const loc = j.categories?.location || j.workplaceType || '';
        if (!/remote|worldwide|anywhere|emea|apac|amer|global/i.test(loc)) continue;
        results.push({
          source: 'Lever Direct',
          company: slug.charAt(0).toUpperCase() + slug.slice(1),
          title: j.text,
          rawLocation: loc,
          restrictions: [loc],
          rawCategory: j.categories?.team || '',
          salary: 'Not Disclosed',
          description: j.descriptionPlain || '',
          apply_url: j.hostedUrl,
          posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
          vacancies: 'Not stated'
        });
      }
    } catch { /* skip failed board */ }
  }
  return results;
}

// 6. Optional Gemini 2.5 Flash-Lite Fallback for Ambiguous Locations
async function classifyAmbiguousLocationWithAI(rawLocation, title) {

