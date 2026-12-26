import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';

async function pesapalAuth() {
  const base = process.env.PESAPAL_ENV === 'live'
    ? 'https://pay.pesapal.com/v3'
    : 'https://cybqa.pesapal.com/pesapalv3';
  const r = await fetch(`${base}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET,
    }),
  });
  const d = await r.json();
  return { token: d.token, base };
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let uid: string, email: string;
  try {
    const dec = await adminAuth.verifyIdToken(auth);
    uid = dec.uid; email = dec.email || 'user@remotejowi.app';
  } catch { return NextResponse.json({ error: 'bad token' }, { status: 401 }); }

  const { token, base } = await pesapalAuth();
  if (!token) return NextResponse.json({ error: 'pesapal_auth_failed' }, { status: 500 });

  const ipnId = process.env.PESAPAL_IPN_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;
  const order = {
    id: `rj-${uid}-${Date.now()}`,
    currency: 'USD',
    amount: 10.00,
    description: 'Remotejowi Pro — Monthly Subscription ($10)',
    callback_url: `${siteUrl}/dashboard?paid=1`,
    notification_id: ipnId,
    billing_address: { email_address: email, country_code: 'UG', first_name: 'Remotejowi', last_name: 'User' },
  };

  const r = await fetch(`${base}/api/Transactions/SubmitOrderRequest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(order),
  });
  const d = await r.json();

  if (d.redirect_url) {
    await adminDb.collection('pendingPayments').doc(order.id).set({
      uid, orderId: order.id, trackingId: d.order_tracking_id, createdAt: Date.now(),
    });
    return NextResponse.json({ redirect_url: d.redirect_url });
  }
  return NextResponse.json({ error: d.error?.message || 'checkout_failed' }, { status: 500 });
}
