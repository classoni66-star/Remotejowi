'use client';
import { useState } from 'react';
import { X, KeyRound } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import { auth } from '@/lib/firebase';

export default function DevCheatModal({ onClose }: { onClose: () => void }) {
  const { user } = useUser();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');

  async function submit() {
    if (!user) { setStatus('err'); return; }
    setStatus('busy');
    try {
      const token = await auth.currentUser?.getIdToken();
      const r = await fetch('/api/dev/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code }),
      });
      if (r.ok) { setStatus('ok'); setTimeout(() => location.reload(), 800); }
      else setStatus('err');
    } catch { setStatus('err'); }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur grid place-items-center p-4">
      <div className="card p-6 max-w-sm w-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-400" />
            <h3 className="font-semibold">Dev unlock</h3>
          </div>
          <button onClick={onClose}><X className="w-4 h-4 text-zinc-400" /></button>
        </div>
        {!user && <p className="text-sm text-amber-400 mb-3">Sign in first.</p>}
        <p className="text-xs text-zinc-500 mb-3">Toggles Pro features on your account for testing. Only the developer knows the code.</p>
        <input
          value={code} onChange={e => setCode(e.target.value)}
          placeholder="Enter dev code" type="password"
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm mb-3"
        />
        <button onClick={submit} disabled={status === 'busy'} className="btn-primary w-full">
          {status === 'busy' ? 'Unlocking…' : status === 'ok' ? 'Unlocked ✓' : 'Unlock Pro'}
        </button>
        {status === 'err' && <p className="text-xs text-red-400 mt-2">Invalid code.</p>}
      </div>
    </div>
  );
}
