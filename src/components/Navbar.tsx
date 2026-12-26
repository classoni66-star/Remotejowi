'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { useUser } from '@/hooks/useUser';
import AuthButton from './AuthButton';
import DevCheatModal from './DevCheatModal';
import { Rocket } from 'lucide-react';

export default function Navbar() {
  const { user } = useUser();
  const taps = useRef<number[]>([]);
  const [showDev, setShowDev] = useDevState();

  function handleLogoTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < 2000), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      setShowDev(true);
    }
  }

  return (
    <>
      <nav className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          <button onClick={handleLogoTap} className="flex items-center gap-2 font-bold text-lg select-none">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 grid place-items-center">
              <Rocket className="w-4 h-4" />
            </span>
            Remotejowi
          </button>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="text-sm text-zinc-400 hover:text-white px-3 py-2">Dashboard</Link>
            <Link href="/pricing" className="text-sm text-zinc-400 hover:text-white px-3 py-2">Pricing</Link>
            {user && <Link href="/settings" className="text-sm text-zinc-400 hover:text-white px-3 py-2">Settings</Link>}
            <AuthButton compact />
          </div>
        </div>
      </nav>
      {showDev && <DevCheatModal onClose={() => setShowDev(false)} />}
    </>
  );
}

import { useState } from 'react';
function useDevState() { return useState(false); }
