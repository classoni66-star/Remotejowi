import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';
export const revalidate = 60;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.toLowerCase() || '';
  const region = searchParams.get('region');
  const seniority = searchParams.get('seniority');

  let query: any = adminDb.collection('jobs').orderBy('postedAt', 'desc').limit(60);
  if (region) query = adminDb.collection('jobs').where('regions', 'array-contains', region).orderBy('postedAt', 'desc').limit(60);
  if (seniority) query = adminDb.collection('jobs').where('seniority', '==', seniority).limit(60);

  const snap = await query.get();
  let jobs = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
  if (q) jobs = jobs.filter((j: any) =>
    `${j.title} ${j.company} ${j.category}`.toLowerCase().includes(q)
  );

  return NextResponse.json({ jobs });
}
