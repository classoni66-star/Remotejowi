import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { callGemini } from '@/lib/gemini';
import { canUseFreeCheck, currentMonthKey } from '@/lib/subscription';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SYSTEM = `You are a strict remote-job readiness analyst.
Return ONLY valid JSON matching:
{
  "score": number (0-100),
  "strengths": string[],
  "gaps": string[],
  "tasks": [{ "id": string, "title": string, "why": string, "impact": number (1-25), "done": false }],
  "seniority": "Entry" | "Mid-level" | "Senior",
  "skills": string[],
  "regions": string[] (from: WFA, EMEA, AMER, APAC, NAM, LATAM, EU/UK, US-Only, MEA/SSA, UTC/EOR),
  "years": number
}
Score honestly. Tasks must be concrete and prioritized by impact.`;

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string;
  try { uid = (await adminAuth.verifyIdToken(auth)).uid; }
  catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const userRef = adminDb.collection('users').doc(uid);
  const userSnap = await userRef.get();
  const user = userSnap.exists ? (userSnap.data() as any) : null;

  if (!canUseFreeCheck(user)) {
    return NextResponse.json({ error: 'free_check_used', upgrade: true }, { status: 402 });
  }

  const { pdfBase64, jobTitle, jobDescription } = await req.json();
  if (!pdfBase64) return NextResponse.json({ error: 'missing pdf' }, { status: 400 });

  const prompt = `Target role: ${jobTitle || 'General remote role'}
Job context: ${(jobDescription || '').slice(0, 2000)}

Analyze the attached CV and return JSON.`;

  let raw: string;
  try {
    raw = await callGemini({
      model: 'gemini-2.5-pro',
      system: SYSTEM,
      user: [
        { inlineData: { data: pdfBase64, mimeType: 'application/pdf' } },
        { text: prompt },
      ] as any,
      json: true,
    });
  } catch (e: any) {
    return NextResponse.json({ error: 'ai_error', message: e.message }, { status: 500 });
  }

  let data: any;
  try { data = JSON.parse(raw); } catch { return NextResponse.json({ error: 'ai_parse' }, { status: 500 }); }

  const month = currentMonthKey();
  const prev = user?.freeChecks || {};
  await userRef.set({
    cvFacts: {
      skills: data.skills || [],
      seniority: data.seniority || 'Mid-level',
      regions: data.regions || ['WFA'],
      years: data.years || 0,
    },
    freeChecks: {
      usedThisMonth: prev.lastMonth === month ? (prev.usedThisMonth || 0) + 1 : 1,
      lastMonth: month,
    },
    lastReadiness: data,
  }, { merge: true });

  return NextResponse.json({ result: data });
}
