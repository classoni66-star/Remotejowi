import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { callGemini } from '@/lib/gemini';
import { isPro } from '@/lib/subscription';

export const runtime = 'nodejs';
export const maxDuration = 40;

const SYSTEM = `You write a 3-sentence cold outreach note for a remote job applicant.

Rules:
- Reference the recipient's title + company + role.
- Connect the candidate's strongest skill match to the company's product or team.
- End with a soft, specific CTA (e.g. "open to a 15-min chat next week?").
- Tone: professional, warm, no fluff. No exclamation marks. No "I hope this email finds you well".
- Return ONLY valid JSON: { "pitch": "<the 3 sentences>" }`;

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string;
  try { uid = (await adminAuth.verifyIdToken(auth)).uid; }
  catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const userSnap = await adminDb.collection('users').doc(uid).get();
  const user = userSnap.data() as any;
  if (!isPro(user)) return NextResponse.json({ error: 'pro_required', upgrade: true }, { status: 402 });

  const { jobTitle, company, contactName, contactTitle, jobDescription } = await req.json();
  const cvFacts = user?.cvFacts || { skills: [], seniority: 'Mid-level' };

  const prompt = `Role: ${jobTitle} at ${company}
Recipient: ${contactName} (${contactTitle})
Job context: ${(jobDescription || '').slice(0, 1500)}

Candidate skills: ${cvFacts.skills.join(', ')}
Candidate level: ${cvFacts.seniority}

Write the pitch.`;

  try {
    const raw = await callGemini({ model: 'gemini-2.5-flash', system: SYSTEM, user: prompt, json: true });
    return NextResponse.json({ pitch: JSON.parse(raw).pitch });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
