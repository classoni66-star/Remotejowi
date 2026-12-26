import Link from 'next/link';
import { MapPin, Clock, DollarSign, ArrowRight } from 'lucide-react';
import type { Job } from '@/lib/types';

export default function JobCard({ job }: { job: Job }) {
  return (
    <Link href={`/jobs/${job.id}`} className="card p-5 block hover:border-violet-500/40 transition-colors group">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold mb-1 truncate group-hover:text-violet-300 transition-colors">{job.title}</h3>
          <p className="text-sm text-zinc-400 mb-3">{job.company}</p>
          <div className="flex flex-wrap gap-1.5">
            <span className="chip"><MapPin className="w-3 h-3" /> {job.location || 'Remote'}</span>
            <span className="chip"><DollarSign className="w-3 h-3" /> {job.salary}</span>
            <span className="chip-violet">{job.seniority}</span>
            {job.regions.slice(0, 2).map(r => <span key={r} className="chip-emerald">{r}</span>)}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className="text-xs text-zinc-500 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(job.postedAt).toLocaleDateString()}
          </span>
          <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-violet-400 transition-colors" />
        </div>
      </div>
    </Link>
  );
}
