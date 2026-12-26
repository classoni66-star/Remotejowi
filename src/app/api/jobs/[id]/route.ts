import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const doc = await adminDb.collection('jobs').doc(params.id).get();
  if (!doc.exists) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json({ job: { id: doc.id, ...doc.data() } });
}
