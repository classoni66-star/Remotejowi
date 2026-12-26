'use client';
import Link from 'next/link';
import { X, Sparkles } from 'lucide-react';

export default function PaywallModal({
  open, onClose, reason,
}: { open: boolean; onClose: () => void; reason?: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] bg-black/70 backdrop-blur grid place-items-center p-4">
      <div className="card p-6 max-w-md w-full border-violet-500/30">
        <div className="flex justify-between mb-3">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <button onClick={onClose}><X className="w-4 h-4 text-zinc-400" /></button>
        </div>
        <h3 className="text-xl font-bold mb-2">Unlock Remotejowi Pro</h3>
        <p className="text-sm text-zinc-400 mb-5">
          {reason || 'Winner Blueprints, unlimited CV checks, recruiter contacts and the Application Kit — all for $10/month.'}
        </p>
        <Link href="/pricing" className="btn-primary w-full block text-center">Go Pro — $10/mo</Link>
        <button onClick={onClose} className="w-full text-xs text-zinc-500 mt-3">Maybe later</button>
      </div>
    </div>
  );
}
