'use client';
import { useState, useRef } from 'react';
import { Upload, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import { auth, db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import PaywallModal from './PaywallModal';

interface Task { id: string; title: string; why: string; impact: number; done: boolean; }

export default function ReadinessPanel() {
  const { user } = useUser();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [paywall, setPaywall] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);

  async function upload(file: File) {
    setBusy(true);
    try {
      const buf = await file.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      const token = await auth.currentUser?.getIdToken();
      const r = await fetch('/api/readiness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pdfBase64: b64 }),
      });
      if (r.status === 402) { setPaywall(true); return; }
      const d = await r.json();
      if (d.result) {
        setResult(d.result);
        setTasks(d.result.tasks || []);
      }
    } finally { setBusy(false); }
  }

  async function toggleTask(idx: number) {
    const next = [...tasks];
    next[idx] = { ...next[idx], done: !next[idx].done };
    setTasks(next);
    // Persist task completion cheaply, no API call
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), { lastTasks: next });
    }
  }

  if (result) {
    return (
      <div className="space-y-4">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your readiness score</h2>
            <div className="text-3xl font-bold text-violet-400">{result.score}</div>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden mb-6">
            <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all" style={{ width: `${result.score}%` }} />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-medium text-emerald-400 mb-2">Strengths</h3>
              <ul className="space-y-1.5 text-sm text-zinc-300">
                {result.strengths.map((s: string, i: number) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-medium text-amber-400 mb-2">Gaps</h3>
              <ul className="space-y-1.5 text-sm text-zinc-300">
                {result.gaps.map((s: string, i: number) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" /> Tasks that move the needle
          </h3>
          <div className="space-y-2">
            {tasks.map((t, i) => (
              <button
                key={t.id} onClick={() => toggleTask(i)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                  t.done ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-zinc-800 hover:border-violet-500/40'
                }`}
              >
                {t.done ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" /> : <Circle className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />}
                <div className="min-w-0 flex-1">
                  <div className={`font-medium text-sm ${t.done ? 'line-through text-zinc-500' : ''}`}>{t.title}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{t.why}</div>
                </div>
                <span className="chip-violet flex-shrink-0">+{t.impact}</span>
              </button>
            ))}
          </div>
        </div>
        <PaywallModal open={paywall} onClose={() => setPaywall(false)} />
      </div>
    );
  }

  return (
    <div className="card p-8 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 grid place-items-center mx-auto">
        <Upload className="w-5 h-5 text-violet-400" />
      </div>
      <div>
        <h2 className="text-xl font-bold mb-1">Check your CV readiness</h2>
        <p className="text-sm text-zinc-400">Upload your CV (PDF). You get one free check per month.</p>
      </div>
      <input
        ref={fileRef} type="file" accept="application/pdf"
        onChange={e => e.target.files?.[0] && upload(e.target.files[0])}
        className="hidden"
      />
      <button onClick={() => fileRef.current?.click()} disabled={busy} className="btn-primary inline-flex items-center gap-2">
        {busy ? 'Analyzing…' : 'Upload CV & analyze'}
      </button>
      <p className="text-xs text-zinc-500">We delete your raw PDF immediately after extraction. See Privacy Policy.</p>
      <PaywallModal open={paywall} onClose={() => setPaywall(false)} reason="You've used your free check this month." />
    </div>
  );
}
