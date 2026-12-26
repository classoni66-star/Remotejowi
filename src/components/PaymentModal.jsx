import React, { useState } from 'react';
import { X, Lock, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function PaywallModal({ isOpen, onClose, onUnlockSuccess, onStartPesapal }) {
  const [tapCount, setTapCount] = useState(0);
  const [showPinInput, setShowPinInput] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSecretTap = () => {
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= 7) {
      setShowPinInput(true);
      setTapCount(0);
    }
  };

  const verifyDevPin = (e) => {
    e.preventDefault();
    const expectedPin = import.meta.env.VITE_DEV_BYPASS_PIN || 'jowi2026dev';
    if (pin.trim() === expectedPin) {
      sessionStorage.setItem('remotejowi_dev_pro', 'true');
      onUnlockSuccess();
      onClose();
    } else {
      setError('Invalid dev key');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <button onClick={onClose} className="absolute right-4 top-4 text-slate-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>

        {/* Secret 7-tap trigger on badge */}
        <div
          onClick={handleSecretTap}
          className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>REMOTEJOWI PRO</span>
        </div>

        <h2 className="mt-3 text-xl font-bold leading-snug">
          Get your unfair advantage, auto apply to jobs where you are a top applicant.
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Stop guessing why others get hired. Unlock unlimited readiness audits, verified hiring manager contacts, and 1-click ATS application kits.
        </p>

        <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span><strong>Unlimited CV Readiness Audits</strong> (Free tier: 1/month)</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span><strong>Direct Hiring Decision-Maker Contacts</strong> to skip the queue</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span><strong>1-Click Auto-Apply Kits</strong> tailored to each company's ATS</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span><strong>Instant Top-Applicant Push Alerts</strong> before applicant pools flood</span>
          </li>
        </ul>

        <button
          onClick={onStartPesapal}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          <Lock className="h-4 w-4" />
          <span>Unlock Everything — $10 / month</span>
        </button>

        <p className="mt-2 text-center text-xs text-slate-500">
          Secured via Pesapal (Cards & Mobile Money) • Cancel anytime
        </p>

        {showPinInput && (
          <form onSubmit={verifyDevPin} className="mt-4 rounded-xl border border-amber-500/30 bg-slate-950 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Developer Subscription Test Bypass</span>
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter Dev PIN"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Unlock
              </button>
            </div>
            {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}

