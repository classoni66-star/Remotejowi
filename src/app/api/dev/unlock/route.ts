import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(auth)).uid;
  } catch {
    return NextResponse.json({ error: 'bad token' }, { status: 401 });
  }
  const { code } = await req.json();
  const secret = process.env.DEV_CHEAT_CODE;
  if (!secret || code !== secret) {
    return NextResponse.json({ error: 'invalid code' }, { status: 403 });
  }
  await adminDb.collection('users').doc(uid).set(
    { devUnlocked: true, subscription: { status: 'dev' } },
    { merge: true }
  );
  return NextResponse.json({ ok: true });
}
