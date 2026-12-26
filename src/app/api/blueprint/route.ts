import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '@/lib/gemini';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SYSTEM = `You are a hiring intelligence analyst. Given a job posting, reverse-engineer what a "winner" candidate looks like.
Return ONLY valid JSON:
{
  "hiring_signal": string,
  "winner_profile": { "must_have": string[], "nice_to_have": string[], "red_flags": string[] },
  "reference_links": [{ "label": string, "url": string }],
  "first_90_days": string[],
  "pitch_angle": string
}
Only include real, verifiable URLs. Prefer company blog, GitHub, verified search results. Never invent links.`;

export async function POST(req: NextRequest) {
  const { title, company, description, url } = await req.json();
  const prompt = `Job: ${title}
Company: ${company}
URL: ${url}
Description: ${(description || '').slice(0, 3000)}`;

  try {
    const raw = await callGemini({
      model: 'gemini-2.5-flash',
      system: SYSTEM,
      user: prompt,
      json: true,
    });
    return NextResponse.json({ blueprint: JSON.parse(raw) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
