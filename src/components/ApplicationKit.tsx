'use client';
import { useState } from 'react';
import { ClipboardList, Copy, Check, Lock, Zap } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import { isPro } from '@/lib/subscription';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import type { Job } from '@/lib/types';

export default function ApplicationKit({ job }: { job: Job }) {
  const { user } = useUser();
  const [answers, setAnswers] = useState<{ question: string; answer: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  if (!isPro(user)) {
    return (
      <div className="card p-6 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-transparent">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-violet-400 mt-1 flex-shrink-0" />
          <div>
            <h3 className="font-semibold mb-1">1-Click Application Kit — Pro</h3>
            <p className="text-sm text-zinc-400 mb-4">
              Pre-written, job-specific answers to every ATS form question. Paste, submit, done.
            </p>
            <Link href="/pricing" className="btn-primary inline-block">Go Pro — $10/mo</Link>
          </div>
        </div>
      </div>
    );
  }

  async function generate() {
    setLoading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const r = await fetch('/api/application-kit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ jobTitle: job.title, company: job.company, jobDescription: job.description }),
      });
      const d = await r.json();
      if (d.answers) setAnswers(d.answers);
    } finally { setLoading(false); }
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ClipboardList className="w-4 h-4 text-violet-400" />
        <h3 className="font-semibold">1-Click Application Kit</h3>
      </div>

      {answers.length === 0 ? (
        <>
          <p className="text-sm text-zinc-400">
            Generate answers to the 7 most common ATS questions for <strong>{job.title}</strong> at <strong>{job.company}</strong>.
          </p>
          <button onClick={generate} disabled={loading} className="btn-primary inline-flex items-center gap-2">
            <Zap className="w-4 h-4" /> {loading ? 'Generating…' : 'Generate my kit'}
          </button>
        </>
      ) : (
        <div className="space-y-3">
          {answers.map((a, i) => {
            const key = `q-${i}`;
            return (
              <div key={i} className="p-4 rounded-xl border border-zinc-800">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="text-sm font-medium text-zinc-300">{a.question}</span>
                  <button onClick={() => copy(a.answer, key)} className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 flex-shrink-0">
                    {copied === key ? <><Check className="w-3 h-3 text-emerald-400" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
                  </button>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">{a.answer}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
