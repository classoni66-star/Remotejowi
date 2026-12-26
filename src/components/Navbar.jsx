import React from 'react';
import { Bookmark, Sparkles, LogIn, LogOut, Crown } from 'lucide-react';

export default function Navbar({
  user,
  isPro,
  savedCount,
  showSavedOnly,
  onToggleSavedView,
  onSignIn,
  onSignOut,
  onOpenPaywall
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        {/* Brand Logo */}
        <a href="/" className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="Remotejowi" className="h-8 w-8 rounded-lg" />
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Remote<span className="text-emerald-400">jowi</span>
            </span>
          </div>
        </a>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Learning List Toggle */}
          <button
            onClick={onToggleSavedView}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showSavedOnly
                ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">Learning List</span>
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[11px] text-white">
              {savedCount}
            </span>
          </button>

          {/* Pro Status or Upgrade CTA */}
          {isPro ? (
            <span className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
              <Crown className="h-3.5 w-3.5" />
              <span>PRO</span>
            </span>
          ) : (
            <button
              onClick={onOpenPaywall}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-400 transition hover:bg-emerald-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Go Pro</span>
            </button>
          )}

          {/* Auth Button */}
          {user ? (
            <button
              onClick={onSignOut}
              title="Sign out"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <img
                src={user.photoURL || '/icon.svg'}
                alt=""
                className="h-4 w-4 rounded-full"
              />
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-slate-200"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

