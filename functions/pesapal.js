const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const crypto = require('crypto');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

// Switch to 'https://pesapal.com' in production
const PESAPAL_BASE_URL = process.env.PESAPAL_ENV === 'sandbox'
  ? 'https://pesapal.com'
  : 'https://pesapal.com';

// 1. Helper: Authenticate with Pesapal API v3 to get Bearer Token
async function getPesapalToken() {
  const res = await fetch(`${PESAPAL_BASE_URL}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET
    })
  });
  const data = await res.json();
  if (!data.token) {
    throw new Error(`Pesapal Auth failed: ${JSON.stringify(data)}`);
  }
  return data.token;
}

// 2. Helper: Register IPN URL dynamically (or reuse cached IPN ID)
async function getOrRegisterIpnId(token) {
  const configRef = db.collection('system_config').doc('pesapal');
  const snap = await configRef.get();
  if (snap.exists && snap.data().ipn_id) {
    return snap.data().ipn_id;
  }

  const ipnUrl = process.env.PESAPAL_IPN_URL; // Your deployed pesapalIpnWebhook HTTPS URL
  const res = await fetch(`${PESAPAL_BASE_URL}/api/URLSetup/RegisterIPN`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      url: ipnUrl,
      ipn_notification_type: 'POST'
    })
  });

  const data = await res.json();
  if (!data.ipn_id) {
    throw new Error(`IPN Registration failed: ${JSON.stringify(data)}`);
  }

  await configRef.set({ ipn_id: data.ipn_id }, { merge: true });
  return data.ipn_id;
}

// 3. Callable Function: Create $10/month Remotejowi Pro Checkout Order
exports.createPesapalOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in before subscribing.');
  }

  const uid = request.auth.uid;
  const email = request.auth.token.email || 'user@remotejowi.web.app';
  const nameParts = (request.auth.token.name || 'Remotejowi Member').split(' ');

  const token = await getPesapalToken();
  const notificationId = await getOrRegisterIpnId(token);

  const merchantReference = `RJW-${uid.slice(0, 8)}-${Date.now()}`;

  const orderPayload = {
    id: merchantReference,
    currency: 'USD',
    amount: 10.00,
    description: 'Remotejowi Pro — Monthly Subscription ($10)',
    callback_url: 'https://web.app',
    notification_id: notificationId,
    billing_address: {
      email_address: email,
      first_name: nameParts[0] || 'Member',
      last_name: nameParts.slice(1).join(' ') || 'User'
    }
  };

  const res = await fetch(`${PESAPAL_BASE_URL}/api/Transactions/SubmitOrderRequest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(orderPayload)
  });

  const data = await res.json();
  if (!data.redirect_url || !data.order_tracking_id) {
    throw new HttpsError('internal', 'Could not initialize Pesapal checkout.');
  }

  // Save pending transaction mapped to uid so callback/IPN knows who paid
  await db.collection('payments').doc(data.order_tracking_id).set({
    uid,
    merchantReference,
    orderTrackingId: data.order_tracking_id,
    amount: 10.00,
    currency: 'USD',
    status: 'PENDING',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return { redirect_url: data.redirect_url };
});

// 4. Shared Helper: Verify Transaction Status & Unlock Pro for 31 Days
async function verifyAndUnlockSubscription(orderTrackingId) {
  const paymentRef = db.collection('payments').doc(orderTrackingId);
  const paymentSnap = await paymentRef.get();
  if (!paymentSnap.exists) {
    throw new Error('Unknown order tracking ID');
  }

  const paymentData = paymentSnap.data();
  if (paymentData.status === 'COMPLETED') {
    return { status: 'COMPLETED', uid: paymentData.uid };
  }

  const token = await getPesapalToken();
  const res = await fetch(
    `${PESAPAL_BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` }
    }
  );

  const txStatus = await res.json();
  // Pesapal status_code 1 === COMPLETED
  if (txStatus.status_code === 1 || txStatus.payment_status_description === 'Completed') {
    const proExpiresAt = new Date(Date.now() + 31 * 24 * 60 * 60 * 1000).toISOString();

    await paymentRef.update({
      status: 'COMPLETED',
      payment_method: txStatus.payment_method || 'Pesapal',
      confirmation_code: txStatus.confirmation_code || '',
      completedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    await db.collection('users').doc(paymentData.uid).set(
      {
        isPro: true,
        proExpiresAt,
        lastPaymentTrackingId: orderTrackingId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    return { status: 'COMPLETED', uid: paymentData.uid, proExpiresAt };
  }

  return { status: txStatus.payment_status_description || 'PENDING' };
}

// 5. Callable Function: Called by your React /payment-callback route
exports.verifyPesapalPayment = onCall(async (request) => {
  const { orderTrackingId } = request.data;
  if (!orderTrackingId) {
    throw new HttpsError('invalid-argument', 'Missing OrderTrackingId.');
  }
  return await verifyAndUnlockSubscription(orderTrackingId);
});

// 6. HTTPS Webhook: Background IPN listener (unlocks Pro even if user closes browser early)
exports.pesapalIpnWebhook = onRequest(async (req, res) => {
  try {
    const orderTrackingId = req.body?.OrderTrackingId || req.query?.OrderTrackingId;
    const merchantReference = req.body?.OrderMerchantReference || req.query?.OrderMerchantReference;

    if (orderTrackingId) {
      await verifyAndUnlockSubscription(orderTrackingId);
    }

    // Pesapal requires this exact JSON acknowledgment format
    res.status(200).json({
      orderNotificationType: 'IPNCHANGE',
      orderTrackingId: orderTrackingId || '',
      orderMerchantReference: merchantReference || '',
      status: 200
    });
  } catch (err) {
    console.error('IPN error:', err);
    res.status(200).json({ status: 500 });
  }
});

