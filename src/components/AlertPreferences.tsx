'use client';
import { useState, useEffect } from 'react';
import { Bell, Lock, BellRing } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import { isPro } from '@/lib/subscription';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { initFCM } from '@/lib/fcm';
import Link from 'next/link';

const DEFAULT_ALERTS = { enabled: false, push: false, email: false, frequency: 'instant' as const };

export default function AlertPreferences() {
  const { user } = useUser();
  const [enabled, setEnabled] = useState(false);
  const [push, setPush] = useState(false);
  const [email, setEmail] = useState(false);
  const [freq, setFreq] = useState<'instant'|'daily'|'weekly'>('instant');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const a = (user as any).alerts || DEFAULT_ALERTS;
    setEnabled(a.enabled); setPush(a.push); setEmail(a.email); setFreq(a.frequency);
  }, [user]);

  if (!user) return null;

  async function save(next: Partial<typeof DEFAULT_ALERTS>) {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      alerts: {
        enabled, push, email, frequency: freq, sentJobIds: [],
        ...next,
      },
    });
  }

  async function enableAll() {
    setBusy(true);
    try {
      const granted = await Notification.requestPermission();
      if (granted === 'granted') {
        const token = await initFCM();
        if (token) { setPush(true); setEmail(true); setEnabled(true); await save({ enabled: true, push: true, email: true }); }
      } else {
        setEmail(true); setEnabled(true); await save({ enabled: true, email: true });
      }
    } finally { setBusy(false); }
  }

  if (!isPro(user)) {
    return (
      <div className="card p-6 border-violet-500/30">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-violet-400 mt-1 flex-shrink-0" />
          <div>
            <h3 className="font-semibold mb-1">Top Applicant Alerts — Pro</h3>
            <p className="text-sm text-zinc-400 mb-4">
              Get push + email the moment a new job matches your CV profile at 80%+ overlap.
            </p>
            <Link href="/pricing" className="btn-primary inline-block">Go Pro — $10/mo</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center gap-2">
        <BellRing className="w-4 h-4 text-violet-400" />
        <h3 className="font-semibold">Job Alerts</h3>
      </div>

      {!enabled ? (
        <button onClick={enableAll} disabled={busy} className="btn-primary inline-flex items-center gap-2">
          <Bell className="w-4 h-4" /> {busy ? 'Setting up…' : 'Enable job alerts'}
        </button>
      ) : (
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800 cursor-pointer">
            <span className="text-sm">Push notifications</span>
            <input type="checkbox" checked={push} onChange={e => { setPush(e.target.checked); save({ push: e.target.checked }); }} />
          </label>
          <label className="flex items-center justify-between p-3 rounded-xl border border-zinc-800 cursor-pointer">
            <span className="text-sm">Email alerts</span>
            <input type="checkbox" checked={email} onChange={e => { setEmail(e.target.checked); save({ email: e.target.checked }); }} />
          </label>
          <div className="p-3 rounded-xl border border-zinc-800">
            <div className="text-sm mb-2">Frequency</div>
            <select value={freq} onChange={e => { const v = e.target.value as any; setFreq(v); save({ frequency: v }); }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm">
              <option value="instant">Instant</option>
              <option value="daily">Daily digest</option>
              <option value="weekly">Weekly digest</option>
            </select>
          </div>
          <button onClick={() => { setEnabled(false); save({ enabled: false }); }} className="text-sm text-zinc-500 hover:text-red-400">
            Disable alerts
          </button>
        </div>
      )}
    </div>
  );
}
