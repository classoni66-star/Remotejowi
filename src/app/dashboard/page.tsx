'use client';
import { useUser } from '@/hooks/useUser';
import ReadinessPanel from '@/components/ReadinessPanel';
import AuthButton from '@/components/AuthButton';
import Link from 'next/link';
import { FileText, Bookmark, Sparkles } from 'lucide-react';

export default function Dashboard() {
  const { user, loading } = useUser();
  if (loading) return <div className="card p-8 animate-pulse h-64" />;
  if (!user) {
    return (
      <div className="card p-10 text-center space-y-4">
        <h2 className="text-2xl font-bold">Sign in to unlock your dashboard</h2>
        <p className="text-zinc-400 max-w-sm mx-auto">Your readiness score, learning list, and blueprint history live here.</p>
        <AuthButton />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Your dashboard</h1>
          <p className="text-zinc-400 text-sm">Signed in as {user.email}</p>
        </div>
        <Link href="/pricing" className="btn-primary inline-flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Go Pro — $10/mo
        </Link>
      </div>
      <ReadinessPanel />
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bookmark className="w-4 h-4 text-violet-400" />
          <h2 className="font-semibold">Learning List</h2>
        </div>
        {(user.learningList || []).length === 0
          ? <p className="text-sm text-zinc-500">Your saved roles will appear here.</p>
          : <div className="text-sm text-zinc-400">{user.learningList!.length} saved items</div>}
      </div>
    </div>
  );
}
