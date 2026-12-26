import React from 'react';
import { Briefcase, DollarSign, Globe, Clock, Users, Sparkles, ExternalLink, Bookmark } from 'lucide-react';

export default function JobCard({ job, isSaved, onSave, onOpenBlueprint }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 transition hover:border-slate-700">
      <div className="flex flex-col justify-between gap-4 sm:flex-row">
        {/* LEFT SIDE */}
        <div className="space-y-2.5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              {job.company} • Verified Role
            </span>
            <h3 className="mt-0.5 text-lg font-bold text-white">{job.title}</h3>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1">
              <Briefcase className="h-3.5 w-3.5 text-sky-400" />
              {job.level} ({job.years_required || '0-2 yrs'})
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1">
              <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
              {job.salary || 'Not Disclosed'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1">
              <Globe className="h-3.5 w-3.5 text-indigo-400" />
              {job.regions?.join(', ') || 'WFA'}
            </span>
          </div>

          {/* Primary Action Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={() => onOpenBlueprint(job)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              <span>View why applicants actually get hired</span>
            </button>

            <button
              onClick={() => onSave(job)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isSaved
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                  : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{isSaved ? 'Saved' : 'Learning List'}</span>
            </button>

            <a
              href={job.apply_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <span>Apply Now</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex shrink-0 flex-row justify-between border-t border-slate-800 pt-3 text-xs text-slate-400 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="inline-flex items-center gap-1.5 text-slate-300">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            <span>{job.posted_relative || 'Recently posted'}</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <span>Vacancies: {job.vacancies || 'Not stated'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

