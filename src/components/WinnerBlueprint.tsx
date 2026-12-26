'use client';
import { useEffect, useState } from 'react';
import { Target, Lightbulb, ArrowRight, Lock } from 'lucide-react';
import type { Job } from '@/lib/types';
import { useUser } from '@/hooks/useUser';
import { isPro } from '@/lib/subscription';
import Link from 'next/link';

export default function WinnerBlueprint({ job }: { job: Job }) {
  const { user } = useUser();
  const [bp, setBp] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPro(user)) { setLoading(false); return; }
    fetch('/api/blueprint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: job.title, company: job.company, description: job.description, url: job.url }),
    })
      .then(r => r.json())
      .then(d => { setBp(d.blueprint || null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [job.id, user?.uid]);

  if (!isPro(user)) {
    return (
      <div className="card p-6 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-transparent">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-violet-400 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold mb-1">Winner Blueprint — Pro</h3>
            <p className="text-sm text-zinc-400 mb-4">
              Reverse-engineered: what the winning candidate looks like, what they say in their first 90 days, and the exact pitch angle.
            </p>
            <Link href="/pricing" className="btn-primary inline-block">Unlock for $10/mo</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) return <div className="card p-6 h-48 animate-pulse" />;
  if (!bp) return null;

  return (
    <div className="card p-6 space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Target className="w-4 h-4 text-violet-400" />
          <h2 className="font-semibold">Winner Blueprint</h2>
        </div>
        <p className="text-sm text-zinc-300">{bp.hiring_signal}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h3 className="text-sm font-medium text-emerald-400 mb-2">Must-have</h3>
          <ul className="space-y-1 text-sm text-zinc-300">
            {(bp.winner_profile?.must_have || []).map((s: string, i: number) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-2">Nice-to-have</h3>
          <ul className="space-y-1 text-sm text-zinc-300">
            {(bp.winner_profile?.nice_to_have || []).map((s: string, i: number) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-amber-400 mb-2">Red flags to avoid</h3>
        <ul className="space-y-1 text-sm text-zinc-300">
          {(bp.winner_profile?.red_flags || []).map((s: string, i: number) => <li key={i}>• {s}</li>)}
        </ul>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <Lightbulb className="w-4 h-4 text-violet-400" />
          <h3 className="font-semibold text-sm">First 90 days</h3>
        </div>
        <ol className="space-y-2 text-sm text-zinc-300 list-decimal list-inside">
          {(bp.first_90_days || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
        </ol>
      </div>

      <div className="border-t border-zinc-800 pt-4">
        <h3 className="text-sm font-medium mb-2">Your pitch angle</h3>
        <p className="text-sm text-zinc-300 italic">"{bp.pitch_angle}"</p>
      </div>
    </div>
  );
}
