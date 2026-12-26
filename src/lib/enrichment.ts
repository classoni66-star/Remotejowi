import 'server-only';

export type EnrichedContact = {
  name: string;
  title: string;
  email?: string;
  emailConfidence?: number;
  profileUrl?: string;
  provider: 'hunter' | 'lusha' | 'none';
};

/** Hunter.io: domain search + email finder. Free 25/mo. */
export async function hunterFindContacts(companyDomain: string, role: string): Promise<EnrichedContact[]> {
  const key = process.env.HUNTER_API_KEY;
  if (!key) return [];
  const out: EnrichedContact[] = [];

  try {
    // 1. Find likely people via domain search
    const r = await fetch(
      `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(companyDomain)}&limit=10&api_key=${key}`
    );
    const d = await r.json();
    const emails = d?.data?.emails || [];

    // 2. Score candidates: role keywords in position
    const roleKeys = role.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    const scored = emails
      .map((e: any) => ({
        name: [e.first_name, e.last_name].filter(Boolean).join(' ').trim(),
        title: e.position || '',
        email: e.value,
        emailConfidence: e.confidence,
        profileUrl: e.linkedin || undefined,
        score: roleKeys.reduce((s, k) => s + (e.position?.toLowerCase().includes(k) ? 2 : 0), 0)
          + (e.position?.match(/recruiter|talent|hiring|manager|lead|head|director/i) ? 3 : 0),
      }))
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 3);

    for (const c of scored) {
      if (!c.email) continue;
      out.push({ ...c, provider: 'hunter' });
    }
  } catch (e) {
    console.error('hunter error', e);
  }

  return out;
}

/** Lusha is a fallback — usually requires auth on paid plans; returns empty on failure. */
export async function lushaFindContacts(companyDomain: string): Promise<EnrichedContact[]> {
  const key = process.env.LUSHA_API_KEY;
  if (!key) return [];
  try {
    const r = await fetch('https://api.lusha.com/person', {
      method: 'POST',
      headers: { 'api_key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: companyDomain, seniority: ['manager', 'director', 'head', 'vp'] }),
    });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.people || []).slice(0, 3).map((p: any) => ({
      name: `${p.firstName || ''} ${p.lastName || ''}`.trim(),
      title: p.title || '',
      email: p.email,
      profileUrl: p.linkedinUrl,
      provider: 'lusha' as const,
    }));
  } catch {
    return [];
  }
}

export async function findContacts(company: string, role: string): Promise<EnrichedContact[]> {
  const domain = company.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30) + '.com';
  let contacts = await hunterFindContacts(domain, role);
  if (contacts.length === 0) contacts = await lushaFindContacts(domain);
  return contacts.slice(0, 3);
}
