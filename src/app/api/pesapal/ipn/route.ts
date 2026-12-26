import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

async function getToken() {
  const base = process.env.PESAPAL_ENV === 'live'
    ? 'https://pay.pesapal.com/v3' : 'https://cybqa.pesapal.com/pesapalv3';
  const r = await fetch(`${base}/api/Auth/RequestToken`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ consumer_key: process.env.PESAPAL_CONSUMER_KEY, consumer_secret: process.env.PESAPAL_CONSUMER_SECRET }),
  });
  return { token: (await r.json()).token, base };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const trackingId = searchParams.get('OrderTrackingId');
  if (!trackingId) return NextResponse.json({ ok: true });

  const { token, base } = await getToken();
  const statusRes = await fetch(
    `${base}/api/Transactions/GetTransactionStatus?orderTrackingId=${trackingId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const status = await statusRes.json();

  const pending = await adminDb.collection('pendingPayments')
    .where('trackingId', '==', trackingId).limit(1).get();

  if (!pending.empty && status.payment_status_description === 'Completed') {
    const p = pending.docs[0].data() as any;
    await adminDb.collection('users').doc(p.uid).set({
      subscription: { status: 'pro', until: Date.now() + 31 * 24 * 3600 * 1000 },
    }, { merge: true });
  }

  return NextResponse.json({ ok: true });
}
