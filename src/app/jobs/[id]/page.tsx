'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Clock, DollarSign, ExternalLink, Briefcase } from 'lucide-react';
import WinnerBlueprint from '@/components/WinnerBlueprint';
import type { Job } from '@/lib/types';
import { REGIONS } from '@/lib/regions';

export default function JobPage() {
  const params = useParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/jobs/${params.id}`)
      .then(r => r.json())
      .then(d => { setJob(d.job || null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [params.id]);

  if (loading) return <div className="card p-8 animate-pulse h-64" />;
  if (!job) return <div className="card p-8 text-center">Job not found.</div>;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to jobs
      </Link>

      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold mb-1">{job.title}</h1>
            <p className="text-zinc-400">{job.company}</p>
          </div>
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2">
            Apply now <ExternalLink className="w-4 h-4" />
          </a>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <span className="chip"><MapPin className="w-3.5 h-3.5" /> {job.location || 'Remote'}</span>
          <span className="chip"><DollarSign className="w-3.5 h-3.5" /> {job.salary}</span>
          <span className="chip"><Briefcase className="w-3.5 h-3.5" /> {job.seniority} · {job.yearsRequired}</span>
          <span className="chip"><Clock className="w-3.5 h-3.5" /> {new Date(job.postedAt).toLocaleDateString()}</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {job.regions.map(tag => {
            const r = REGIONS.find(x => x.tag === tag);
            return <span key={tag} className="chip-violet">{r?.emoji} {tag}</span>;
          })}
        </div>
      </div>

      <WinnerBlueprint job={job} />

      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-3">Job description</h2>
        <p className="text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">{job.description}</p>
      </div>
    </div>
  );
}
