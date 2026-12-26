import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});
const db = getFirestore();

// ——— normalizer (mirrors lib/normalizer.ts)
function mapRegions(text) {
  const t = (text || '').toLowerCase();
  const map = [
    ['WFA', /worldwide|anywhere|global/],
    ['EMEA', /\bemea\b/],
    ['AMER', /\bamer\b/],
    ['APAC', /\bapac\b|asia[\s-]?pacific/],
    ['NAM', /north\s*america|usa?\s*(and|&)\s*canada/],
    ['LATAM', /\blatam\b|latin\s*america/],
    ['EU/UK', /europe|\buk\b.*\beu\b/],
    ['US-Only', /(us|usa)\s*only/],
    ['MEA/SSA', /\bmea\b|sub[\s-]?saharan/],
    ['UTC/EOR', /\butc\b|\beor\b/],
  ];
  const found = new Set();
  for (const [tag, re] of map) if (re.test(t)) found.add(tag);
  if (!found.size) found.add('WFA');
  return Array.from(found);
}
const seniority = t => /intern|jr|junior|entry/i.test(t) ? 'Entry'
  : /senior|sr\.|staff|principal|lead|head|director/i.test(t) ? 'Senior'
  : 'Mid-level';
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36); };
const strip = s => (s || '').replace(/<[^>]+>/g, '');

// ——— fetchers
async function himalayas() {
  const r = await fetch('https://himalayas.app/jobs/api?limit=20');
  const d = await r.json();
  return (d.jobs || []).map(j => ({
    title: j.title, company: j.companyName || j.company,
    location: j.locationRestrictions?.join(', ') || j.location || 'Remote',
    description: j.excerpt || j.description,
    url: j.applicationLink || j.guid,
    salary: j.salary, pubDate: j.pubDate,
    source: 'himalayas',
  }));
}

async function jobicy() {
  const r = await fetch('https://jobicy.com/api/v2/remote-jobs?count=50');
  const d = await r.json();
  return (d.jobs || []).map(j => ({
    title: j.jobTitle, company: j.companyName,
    location: j.jobGeo, description: j.jobExcerpt,
    url: j.url, salary: j.annualSalaryMin ? `$${j.annualSalaryMin}-${j.annualSalaryMax}` : '',
    pubDate: j.pubDate, source: 'jobicy',
  }));
}

async function remoteok() {
  const r = await fetch('https://remoteok.com/api');
  const d = await r.json();
  return (Array.isArray(d) ? d.slice(1) : []).map(j => ({
    title: j.position, company: j.company,
    location: j.location || 'Remote',
    description: j.description,
    url: j.url || `https://remoteok.com/remote-jobs/${j.id}`,
    salary: j.salary_min ? `$${j.salary_min}-${j.salary_max}` : '',
    pubDate: new Date(j.date).toString(), source: 'remoteok',
  }));
}

async function greenhouse(slug) {
  const r = await fetch(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  if (!r.ok) return [];
  const d = await r.json();
  return (d.jobs || []).map(j => ({
    title: j.title, company: slug.replace(/-/g, ' '),
    location: j.location?.name || 'Remote',
    description: strip(j.content),
    url: j.absolute_url, pubDate: j.updated_at, source: 'greenhouse',
  }));
}

async function lever(slug) {
  const r = await fetch(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  if (!r.ok) return [];
  const d = await r.json();
  return (d || []).map(j => ({
    title: j.text, company: slug.replace(/-/g, ' '),
    location: j.categories?.location || 'Remote',
    description: j.descriptionPlain || strip(j.description),
    url: j.hostedUrl, pubDate: new Date(j.createdAt).toString(), source: 'lever',
  }));
}

// ——— pipeline
const GREENHOUSE_SLUGS = ['gitlab', 'discord', 'figma', 'notion', 'vercel'];
const LEVER_SLUGS = ['buffer', 'doist', 'toggl', 'hotjar'];

async function run() {
  const sources = [
    ['himalayas', himalayas], ['jobicy', jobicy], ['remoteok', remoteok],
  ];
  let all = [];
  for (const [name, fn] of sources) {
    try {
      const jobs = await fn();
      console.log(`${name}: ${jobs.length} jobs`);
      all.push(...jobs);
    } catch (e) { console.error(`${name} failed:`, e.message); }
  }
  for (const s of GREENHOUSE_SLUGS) {
    try { all.push(...await greenhouse(s)); } catch {}
  }
  for (const s of LEVER_SLUGS) {
    try { all.push(...await lever(s)); } catch {}
  }

  const seen = new Set();
  const batch = db.batch();
  let written = 0;

  for (const raw of all) {
    if (!raw.title || !raw.url) continue;
    const id = hash(`${raw.company}|${raw.title}|${raw.location}`.toLowerCase());
    if (seen.has(id)) continue;
    seen.add(id);

    const postedAt = raw.pubDate ? new Date(raw.pubDate).getTime() : Date.now();
    const ref = db.collection('jobs').doc(id);
    batch.set(ref, {
      title: raw.title, company: raw.company, companySlug: (raw.company || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      location: raw.location || 'Remote',
      regions: mapRegions(`${raw.location} ${raw.description}`),
      seniority: seniority(raw.title),
      yearsRequired: 'Not stated',
      salary: raw.salary || 'Not Disclosed',
      category: 'Technology & Engineering',
      description: (raw.description || '').slice(0, 4000),
      url: raw.url, source: raw.source,
      postedAt: isNaN(postedAt) ? Date.now() : postedAt,
      vacancies: '— / Not stated',
      isLegit: !/commission[\s-]?only|unpaid|pay\s*to\s*apply/i.test(raw.description || ''),
      dedupeHash: id,
    }, { merge: true });
    written++;
  }
  await batch.commit();
  console.log(`Wrote ${written} jobs to Firestore.`);
}

run().catch(e => { console.error(e); process.exit(1); });
