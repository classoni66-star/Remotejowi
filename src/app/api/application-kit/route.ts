import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { callGemini } from '@/lib/gemini';
import { isPro } from '@/lib/subscription';

export const runtime = 'nodejs';
export const maxDuration = 45;

const SYSTEM = `You pre-fill an ATS application for a remote job applicant.
Return ONLY valid JSON: { "answers": [{ "question": string, "answer": string }] }
Questions to answer (use exactly these):
1. "Why do you want to work here?"
2. "What is your greatest professional strength?"
3. "Tell us about a challenging project you led or contributed to."
4. "What are your salary expectations?"
5. "Why are you leaving your current role (or why are you looking)?"
6. "When can you start?"
7. "Anything else we should know?"

Each answer: 2-4 sentences max, specific, non-generic, echoes the job description language, weaves in the candidate's actual skills/level.`;

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string;
  try { uid = (await adminAuth.verifyIdToken(auth)).uid; }
  catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const user = (await adminDb.collection('users').doc(uid).get()).data() as any;
  if (!isPro(user)) return NextResponse.json({ error: 'pro_required', upgrade: true }, { status: 402 });

  const { jobTitle, company, jobDescription } = await req.json();
  const facts = user?.cvFacts || { skills: [], seniority: 'Mid-level', years: 0 };

  const prompt = `Role: ${jobTitle} at ${company}
Description excerpt: ${(jobDescription || '').slice(0, 2500)}

Candidate:
- Seniority: ${facts.seniority}
- Years: ${facts.years}
- Top skills: ${facts.skills.slice(0, 15).join(', ')}

Return the JSON answers.`;

  try {
    const raw = await callGemini({ model: 'gemini-2.5-flash', system: SYSTEM, user: prompt, json: true });
    const parsed = JSON.parse(raw);
    return NextResponse.json({ answers: parsed.answers || [] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
