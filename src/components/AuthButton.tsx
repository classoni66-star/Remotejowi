'use client';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { useUser } from '@/hooks/useUser';
import { LogIn, LogOut } from 'lucide-react';

export default function AuthButton({ compact = false }: { compact?: boolean }) {
  const { user, loading } = useUser();
  if (loading) return null;

  if (user) {
    if (compact) return (
      <button onClick={() => signOut(auth)} title="Sign out" className="w-8 h-8 rounded-full overflow-hidden border border-zinc-700">
        {user.photo ? <img src={user.photo} alt="" className="w-full h-full object-cover" /> : <LogOut className="w-4 h-4 m-auto" />}
      </button>
    );
    return <button onClick={() => signOut(auth)} className="btn-ghost">Sign out</button>;
  }

  const signIn = () => signInWithPopup(auth, googleProvider).catch(console.error);

  if (compact) return (
    <button onClick={signIn} className="btn-primary text-sm px-3 py-2 inline-flex items-center gap-1.5">
      <LogIn className="w-4 h-4" /> Sign in
    </button>
  );
  return <button onClick={signIn} className="btn-primary">Sign in with Google</button>;
}
