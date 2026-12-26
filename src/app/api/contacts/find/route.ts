import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { findContacts } from '@/lib/enrichment';
import { isPro, currentMonthKey } from '@/lib/subscription';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let uid: string;
  try { uid = (await adminAuth.verifyIdToken(auth)).uid; }
  catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const userRef = adminDb.collection('users').doc(uid);
  const userSnap = await userRef.get();
  const user = userSnap.exists ? (userSnap.data() as any) : null;

  if (!isPro(user)) {
    return NextResponse.json({ error: 'pro_required', upgrade: true }, { status: 402 });
  }

  const month = currentMonthKey();
  const prevCredits = user?.proCredits || { contacts: 10, resetMonth: month };
  const credits = prevCredits.resetMonth === month ? prevCredits.contacts : 10;

  if (credits <= 0) {
    return NextResponse.json({ error: 'no_credits', resetMonth: month }, { status: 429 });
  }

  const { company, role } = await req.json();
  if (!company || !role) return NextResponse.json({ error: 'missing fields' }, { status: 400 });

  const contacts = await findContacts(company, role);

  await userRef.set({
    proCredits: { contacts: credits - 1, resetMonth: month },
  }, { merge: true });

  return NextResponse.json({ contacts, creditsRemaining: credits - 1 });
}
