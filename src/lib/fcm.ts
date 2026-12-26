'use client';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { app, auth } from './firebase';

export async function initFCM(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;
  if (!(await isSupported())) return null;
  if (Notification.permission === 'denied') return null;

  try {
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!,
      serviceWorkerRegistration: reg,
    });
    if (!token) return null;
    await registerToken(token);
    onMessage(messaging, (payload) => {
      // Foreground notification — show native toast
      new Notification(payload.notification?.title || 'Remotejowi', {
        body: payload.notification?.body,
        icon: '/icon-192.png',
      });
    });
    return token;
  } catch (e) {
    console.error('FCM init failed', e);
    return null;
  }
}

async function registerToken(token: string) {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) return;
  await fetch('/api/alerts/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ token }),
  });
}
