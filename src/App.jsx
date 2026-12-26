import React, { useState, useEffect, useMemo } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  collection, query, orderBy, limit, getDocs, doc, onSnapshot, setDoc, arrayUnion, arrayRemove
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Search, Filter, Sparkles, ShieldCheck, Trash2 } from 'lucide-react';

import { auth, googleProvider, db, functions } from './config/firebase';
import { REMOTE_REGIONS } from './data/regions';
import Navbar from './components/Navbar';
import JobCard from './components/JobCard';
import WinnerModal from './components/WinnerModal';
import PaywallModal from './components/PaywallModal';
import WhatsAppFloat from './components/WhatsAppFloat';
import PaymentCallback from './components/PaymentCallback';

const CATEGORIES = [
  'All Categories',
  'Technology & Engineering',
  'Design & Creative',
  'Product & Project Management',
  'Marketing & Content',
  'Sales & Business Development',
  'Customer Support & Operations',
  'Finance, Accounting & Legal',
  'Human Resources & Recruiting',
  'Education, Healthcare & Specialized Fields'
];

function formatRelativeTime(isoString) {
  if (!isoString) return 'Recently';
  const diffHours = Math.floor((Date.now() - new Date(isoString).getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const days = Math.floor(diffHours / 24);
  return `${days}d ago`;
}

export default function App() {
  // Check if returning from Pesapal checkout
  const isCallbackRoute =
    window.location.pathname.includes('payment-callback') ||
    new URLSearchParams(window.location.search).has('OrderTrackingId');

  const [user, setUser] = useState(null);
  const [firestorePro, setFirestorePro] = useState(false);
  const [devPro, setDevPro] = useState(
    () => sessionStorage.getItem('remotejowi_dev_pro') === 'true'
  );

  // Jobs & Filters
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegions, setSelectedRegions] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Learning List (Guest localStorage + Firestore sync)
  const [savedJobs, setSavedJobs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('remotejowi_guest_saved') || '[]');
    } catch {
      return [];
    }
  });

  // Modals
  const [activeJobModal, setActiveJobModal] = useState(null);
  const [paywallOpen, setPaywallOpen] = useState(false);

  const isPro = firestorePro || devPro;

  // 1. Check URL ?dev_unlock=PIN shortcut on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const unlockPin = params.get('dev_unlock');
    const expectedPin = import.meta.env.VITE_DEV_BYPASS_PIN || 'jowi2026dev';
    if (unlockPin && unlockPin === expectedPin) {
      sessionStorage.setItem('remotejowi_dev_pro', 'true');
      setDevPro(true);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // 2. Listen to Auth & User Profile in Firestore
  useEffect(() => {
    let unsubUserDoc = () => {};
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        unsubUserDoc = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setFirestorePro(data.isPro === true);
            if (Array.isArray(data.learningList)) {
              setSavedJobs(data.learningList);
            }
          }
        });
      } else {
        setFirestorePro(false);
      }
    });
    return () => {
      unsubAuth();
      unsubUserDoc();
    };
  }, []);

  // 3. Fetch Normalized Verified Jobs from Firestore
  useEffect(() => {
    async function loadJobs() {
      setLoadingJobs(true);
      try {
        const q = query(
          collection(db, 'jobs'),
          orderBy('posted_timestamp', 'desc'),
          limit(150)
        );
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({
          ...d.data(),
          posted_relative: formatRelativeTime(d.data().posted_at)
        }));
        setJobs(list);
      } catch (err) {
        console.error('Failed to load jobs:', err);
      } finally {
        setLoadingJobs(false);
      }
    }
    loadJobs();
  }, []);

  // Google Sign-In Handler
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Sign-in error:', err);
    }
  };

  // Multi-select Region Toggle
  const toggleRegion = (regionId) => {
    setSelectedRegions((prev) =>
      prev.includes(regionId) ? prev.filter((r) => r !== regionId) : [...prev, regionId]
    );
  };

  // Save / Unsave to Learning List (Guest allows 1 role; signed-in syncs unlimited)
  const handleToggleSave = async (job, blueprint = null) => {
    const exists = savedJobs.some((s) => s.id === job.id);

    if (!user) {
      if (exists) {
        const updated = savedJobs.filter((s) => s.id !== job.id);
        setSavedJobs(updated);
        localStorage.setItem('remotejowi_guest_saved', JSON.stringify(updated));
      } else if (savedJobs.length >= 1) {
        // Trigger Google Sign-In when guest tries to save more than 1 role
        await handleSignIn();
      } else {
        const updated = [{ ...job, blueprint }];
        setSavedJobs(updated);
        localStorage.setItem('remotejowi_guest_saved', JSON.stringify(updated));
      }
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    if (exists) {
      const target = savedJobs.find((s) => s.id === job.id);
      await setDoc(userRef, { learningList: arrayRemove(target) }, { merge: true });
    } else {
      await setDoc(
        userRef,
        { learningList: arrayUnion({ ...job, blueprint, savedAt: new Date().toISOString() }) },
        { merge: true }
      );
    }
  };

  // Start $10/month Pesapal Checkout
  const handleStartPesapal = async () => {
    if (!user) {
      await handleSignIn();
      return;
    }
    try {
      const createOrder = httpsCallable(functions, 'createPesapalOrder');
      const res = await createOrder();
      if (res.data?.redirect_url) {
        window.location.href = res.data.redirect_url;
      }
    } catch (err) {
      alert('Unable to start Pesapal checkout right now. Please try again.');
    }
  };

  // GDPR Right to Erasure
  const handleDeleteMyData = async () => {
    if (!user) return;
    if (!window.confirm('Delete all your saved jobs, alert skills, and CV data permanently?')) return;
    await setDoc(doc(db, 'users', user.uid), {
      learningList: [],
      alert_skills: [],
      deletedAt: new Date().toISOString()
    });
    setSavedJobs([]);
    alert('Your personal data and Learning List have been erased.');
  };

  // Filtered Job Feed
  const filteredJobs = useMemo(() => {
    const pool = showSavedOnly ? savedJobs : jobs;
    return pool.filter((job) => {
      const matchesCategory =
        selectedCategory === 'All Categories' || job.category === selectedCategory;
      const matchesRegion =
        selectedRegions.length === 0 ||
        (job.regions || []).some((r) => selectedRegions.includes(r));
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.description?.toLowerCase().includes(q);

      return matchesCategory && matchesRegion && matchesQuery;
    });
  }, [jobs, savedJobs, showSavedOnly, selectedCategory, selectedRegions, searchQuery]);

  if (isCallbackRoute) {
    return (
      <PaymentCallback
        onContinue={() => {
          window.location.href = '/';
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      <Navbar
        user={user}
        isPro={isPro}
        savedCount={savedJobs.length}
        showSavedOnly={showSavedOnly}
        onToggleSavedView={() => setShowSavedOnly((v) => !v)}
        onSignIn={handleSignIn}
        onSignOut={() => signOut(auth)}
        onOpenPaywall={() => setPaywallOpen(true)}
      />

      {/* Hero & Search Section */}
      <main className="mx-auto max-w-5xl px-4 pt-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Apply only to verified remote jobs where you are a{' '}
            <span className="text-emerald-400">top applicant.</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Reverse-engineer what actually gets candidates hired, check your CV readiness, and reach hiring decision-makers directly.
          </p>
        </div>

        {/* Search + Category Bar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role title, skill, or company..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="relative sm:w-64">
            <Filter className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}

