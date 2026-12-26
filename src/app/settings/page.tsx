'use client';
import { useState } from 'react';
import { useUser } from '@/hooks/useUser';
import { Trash2 } from 'lucide-react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function Settings() {
  const { user } = useUser();
  const [confirm, setConfirm] = useState(false);

  async function erase() {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid));
    location.reload();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Settings & privacy</h1>
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold">Data & GDPR</h2>
        <p className="text-sm text-zinc-400">
          We delete your raw CV immediately after extracting structured facts. We never store scanned PDFs.
          All AI processing is disclosed in our Privacy Policy: Firebase, Google Cloud, Gemini API, Pesapal.
        </p>
        {user && (
          <div className="pt-3 border-t border-zinc-800">
            {!confirm ? (
              <button onClick={() => setConfirm(true)} className="text-sm text-red-400 hover:text-red-300 inline-flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Delete my CV & data
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-red-400">This permanently deletes your profile, CV facts, scores, and learning list.</p>
                <button onClick={erase} className="btn-ghost text-red-400 border-red-500/30">Confirm permanent deletion</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
