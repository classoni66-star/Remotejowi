'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Search, TrendingUp, ShieldCheck } from 'lucide-react';
import JobCard from '@/components/JobCard';
import type { Job } from '@/lib/types';
import { REGIONS } from '@/lib/regions';

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [seniority, setSeniority] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (region) params.set('region', region);
    if (seniority) params.set('seniority', seniority);
    setLoading(true);
    fetch(`/api/jobs?${params}`)
      .then(r => r.json())
      .then(d => { setJobs(d.jobs || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [q, region, seniority]);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="pt-6 text-center">
        <div className="inline-flex items-center gap-2 chip-violet mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Winner Blueprint engine now live</span>
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">
          Land your remote job with<br />
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-emerald-400 bg-clip-text text-transparent">
            proof, not hope.
          </span>
        </h1>
        <p className="text-zinc-400 max-w-xl mx-auto mb-8">
          Every job comes with a reverse-engineered winner blueprint, an honest CV readiness score, and a task list that actually moves the needle.
        </p>
        <div className="flex gap-3 justify-center mb-4">
          <Link href="#jobs" className="btn-primary">Browse jobs</Link>
          <Link href="/dashboard" className="btn-ghost">Check my readiness</Link>
        </div>
        <div className="flex flex-wrap gap-6 justify-center text-xs text-zinc-500 pt-4">
          <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-400" /> No scam jobs</span>
          <span className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-violet-400" /> Live at 15-min intervals</span>
          <span className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-fuchsia-400" /> AI-graded readiness</span>
        </div>
      </section>

      {/* Filters */}
      <section id="jobs" className="scroll-mt-20">
        <div className="card p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search title, company, skill…"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
            <select
              value={region}
              onChange={e => setRegion(e.target.value)}
              className="bg-zinc-950/60 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm"
            >
              <option value="">All regions</option>
              {REGIONS.map(r => <option key={r.tag} value={r.tag}>{r.emoji} {r.tag} — {r.label}</option>)}
            </select>
            <select
              value={seniority}
              onChange={e => setSeniority(e.target.value)}
              className="bg-zinc-950/60 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm"
            >
              <option value="">Any level</option>
              <option value="Entry">Entry</option>
              <option value="Mid-level">Mid-level</option>
              <option value="Senior">Senior</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map(i => <div key={i} className="card h-32 animate-pulse" />)}
          </div>
        ) : jobs.length === 0 ? (
          <div className="card p-12 text-center text-zinc-500">
            No jobs yet — run the scraper (`npm run scrape`) to populate the feed.
          </div>
        ) : (
          <div className="grid gap-4">
            {jobs.map(job => <JobCard key={job.id} job={job} />)}
          </div>
        )}
      </section>
    </div>
  );
}
