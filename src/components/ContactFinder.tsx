'use client';
import { useState } from 'react';
import { UserSearch, Copy, Check, Mail, Linkedin, Sparkles, Lock } from 'lucide-react';
import { useUser } from '@/hooks/useUser';
import { isPro } from '@/lib/subscription';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import type { Job } from '@/lib/types';

interface Contact {
  name: string; title: string; email?: string; emailConfidence?: number;
  profileUrl?: string; provider: string;
}

export default function ContactFinder({ job }: { job: Job }) {
  const { user } = useUser();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [pitches, setPitches] = useState<Record<string, string>>({});
  const [pitchBusy, setPitchBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isPro(user)) {
    return (
      <div className="card p-6 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-transparent">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-violet-400 mt-1 flex-shrink-0" />
          <div>
            <h3 className="font-semibold mb-1">Direct recruiter contact — Pro</h3>
            <p className="text-sm text-zinc-400 mb-4">
              Skip the ATS. Get the verified email of the hiring manager plus a ready-to-send 3-sentence pitch.
            </p>
            <Link href="/pricing" className="btn-primary inline-block">Go Pro — $10/mo</Link>
          </div>
        </div>
      </div>
    );
  }

  async function find() {
    setLoading(true); setError(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      const r = await fetch('/api/contacts/find', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ company: job.company, role: job.title }),
      });
      const d = await r.json();
      if (!r.ok) setError(d.error === 'no_credits' ? 'No credits left this month.' : d.error);
      else { setContacts(d.contacts); setCredits(d.creditsRemaining); }
    } finally { setLoading(false); }
  }

  async function generatePitch(c: Contact) {
    setPitchBusy(c.email || c.name);
    try {
      const token = await auth.currentUser?.getIdToken();
      const r = await fetch('/api/contacts/pitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          jobTitle: job.title, company: job.company,
          contactName: c.name, contactTitle: c.title,
          jobDescription: job.description,
        }),
      });
      const d = await r.json();
      if (d.pitch) setPitches(prev => ({ ...prev, [c.email || c.name]: d.pitch }));
    } finally { setPitchBusy(null); }
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UserSearch className="w-4 h-4 text-violet-400" />
          <h3 className="font-semibold">Find a hiring decision-maker</h3>
        </div>
        {credits !== null && <span className="chip">{credits} credits left</span>}
      </div>

      {contacts.length === 0 ? (
        <>
          <p className="text-sm text-zinc-400">
            We'll search for the recruiter or department head at <strong>{job.company}</strong> and verify their email.
          </p>
          <button onClick={find} disabled={loading} className="btn-primary inline-flex items-center gap-2">
            {loading ? 'Searching…' : 'Find contact (1 credit)'}
          </button>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </>
      ) : (
        <div className="space-y-3">
          {contacts.map((c, i) => {
            const key = c.email || c.name;
            const pitch = pitches[key];
            return (
              <div key={i} className="p-4 rounded-xl border border-zinc-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-sm text-zinc-400">{c.title}</div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {c.email && (
                        <button onClick={() => copy(c.email!, key + '-e')} className="chip text-xs inline-flex items-center gap-1 hover:border-violet-500/40">
                          <Mail className="w-3 h-3" />
                          {c.email}
                          {copied === key + '-e' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      )}
                      {c.profileUrl && (
                        <a href={c.profileUrl} target="_blank" rel="noopener noreferrer" className="chip text-xs inline-flex items-center gap-1">
                          <Linkedin className="w-3 h-3" /> Profile
                        </a>
                      )}
                    </div>
                  </div>
                  <span className="chip text-[10px] uppercase">{c.provider}</span>
                </div>

                {pitch ? (
                  <div className="p-3 rounded-lg bg-violet-500/5 border border-violet-500/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-violet-300 font-medium">Outreach pitch</span>
                      <button onClick={() => copy(pitch, key + '-p')} className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1">
                        {copied === key + '-p' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copied === key + '-p' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed">{pitch}</p>
                  </div>
                ) : (
                  <button onClick={() => generatePitch(c)} disabled={pitchBusy === key} className="btn-ghost text-sm inline-flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    {pitchBusy === key ? 'Writing…' : 'Generate outreach pitch'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
