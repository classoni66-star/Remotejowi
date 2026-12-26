'use client';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserDoc } from '@/lib/types';

export function useUser() {
  const [user, setUser] = useState<UserDoc | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) { setUser(null); setLoading(false); return; }
      const ref = doc(db, 'users', fbUser.uid);
      // Ensure doc exists
      await setDoc(ref, {
        uid: fbUser.uid,
        email: fbUser.email || '',
        name: fbUser.displayName || '',
        photo: fbUser.photoURL || '',
        createdAt: Date.now(),
      }, { merge: true });
      const unsubDoc = onSnapshot(ref, snap => {
        setUser(snap.data() as UserDoc);
        setLoading(false);
      });
      return () => unsubDoc();
    });
    return () => unsub();
  }, []);

  return { user, loading };
}
