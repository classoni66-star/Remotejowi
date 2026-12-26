'use client';
import { Check, Sparkles } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import AuthButton from '@/components/AuthButton';
import { useState } from 'react';

const features = [
  'Unlimited CV Readiness Checks',
  'Winner Blueprint for every job',
  'Verified recruiter contacts',
  '1-Click Application Kit',
  'Priority Top-Applicant alerts',
  'Auto-Apply browser autofill',
];

export default function Pricing() {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);

  async function checkout() {
    setBusy(true);
    try {
      const r = await fetch('/api/pesapal/checkout', { method: 'POST' });
      const d = await r.json();
      if (d.redirect_url) window.location.href = d.redirect_url;
      else alert(d.error || 'Checkout failed');
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Remotejowi Pro</h1>
        <p className="text-zinc-400">Everything serious remote applicants need.</p>
      </div>
      <div className="card p-6 border-violet-500/30 bg-gradient-to-b from-violet-500/5 to-transparent">
        <div className="flex items-baseline gap-2 mb-6">
          <span className="text-4xl font-bold">$10</span>
          <span className="text-zinc-400">/ month</span>
        </div>
        <ul className="space-y-3 mb-6">
          {features.map(f => (
            <li key={f} className="flex items-start gap-2.5 text-sm">
              <Check className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        {!user ? <AuthButton /> : (
          <button onClick={checkout} disabled={busy} className="btn-primary w-full inline-flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" /> {busy ? 'Redirecting…' : 'Pay with Pesapal'}
          </button>
        )}
      </div>
    </div>
  );
}
