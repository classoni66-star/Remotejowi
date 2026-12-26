import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string;
  try { uid = (await adminAuth.verifyIdToken(auth)).uid; }
  catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const { token } = await req.json();
  if (!token) return NextResponse.json({ error: 'no token' }, { status: 400 });

  await adminDb.collection('users').doc(uid).set({ fcmToken: token }, { merge: true });
  return NextResponse.json({ ok: true });
}
