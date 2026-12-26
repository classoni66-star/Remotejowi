import React, { useState, useEffect } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  X, Sparkles, Upload, CheckSquare, Square, Lock, Copy, Check,
  ExternalLink, ShieldAlert, UserCheck, Bookmark
} from 'lucide-react';

export default function WinnerModal({
  job,
  user,
  isPro,
  onClose,
  onRequireAuth,
  onOpenPaywall,
  onSaveToLearningList
}) {
  const [activeTab, setActiveTab] = useState('blueprint');
  const [blueprint, setBlueprint] = useState(null);
  const [loadingBlueprint, setLoadingBlueprint] = useState(true);

  // CV Readiness State
  const [gdprConsent, setGdprConsent] = useState(false);
  const [evaluatingCv, setEvaluatingCv] = useState(false);
  const [cvResult, setCvResult] = useState(null);
  const [completedTasks, setCompletedTasks] = useState({});

  // Pro Unfair Advantage State
  const [proKit, setProKit] = useState(null);
  const [loadingPro, setLoadingPro] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const functions = getFunctions();
  const devBypassToken = sessionStorage.getItem('remotejowi_dev_pro') === 'true'
    ? (import.meta.env.VITE_DEV_BYPASS_PIN || 'jowi2026dev')
    : null;

  useEffect(() => {
    if (!job) return;
    let mounted = true;
    setLoadingBlueprint(true);

    const fetchBlueprint = httpsCallable(functions, 'getWinnerBlueprint');
    fetchBlueprint({
      jobId: job.id,
      title: job.title,
      company: job.company,
      description: job.description
    })
      .then((res) => {
        if (mounted) setBlueprint(res.data);
      })
      .catch((err) => console.error('Blueprint error:', err))
      .finally(() => {
        if (mounted) setLoadingBlueprint(false);
      });

    return () => { mounted = false; };
  }, [job]);

  // Convert PDF to Base64 & run server-enforced Readiness Check
  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!gdprConsent) {
      alert('Please tick the privacy consent box before uploading your CV.');
      return;
    }

    setEvaluatingCv(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const evaluateCv = httpsCallable(functions, 'evaluateCvReadiness');
      const res = await evaluateCv({
        pdfBase64: base64,
        jobTitle: job.title,
        company: job.company,
        blueprint,
        devBypassToken
      });

      setCvResult(res.data);
      setCompletedTasks({});
    } catch (err) {
      if (err.message?.includes('FREE_LIMIT_REACHED')) {
        onOpenPaywall();
      } else {
        alert('Could not evaluate CV right now. Please try again.');
      }
    } finally {
      setEvaluatingCv(false);
    }
  };

  // Client-side dynamic score calculation ($0 API cost)
  const dynamicScore = React.useMemo(() => {
    if (!cvResult) return 0;
    const boost = (cvResult.tasks || []).reduce(
      (sum, t) => (completedTasks[t.step_id] ? sum + (t.score_boost || 0) : sum),
      0
    );
    return Math.min(100, (cvResult.readiness_score || 0) + boost);
  }, [cvResult, completedTasks]);

  const toggleTask = (stepId) => {
    setCompletedTasks((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  // Load Pro Recruiter Contact & 1-Click ATS Kit
  const loadProAdvantage = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!isPro) {
      onOpenPaywall();
      return;
    }

    setActiveTab('pro');
    if (proKit) return;

    setLoadingPro(true);
    try {
      const getPro = httpsCallable(functions, 'getProUnfairAdvantage');
      const res = await getPro({
        jobTitle: job.title,
        company: job.company,
        matchedStrengths: cvResult?.matched_strengths || [],
        devBypassToken
      });
      setProKit(res.data);
    } catch (err) {
      if (err.message?.includes('PRO_REQUIRED')) onOpenPaywall();
    } finally {
      setLoadingPro(false);
    }
  };

  const copyText = (key, value) => {
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(''), 2000);
  };

  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-5 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 p-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {job.company}
            </span>
            <h2 className="text-lg font-bold text-white">{job.title}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 px-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('blueprint')}
            className={`border-b-2 px-4 py-3 transition ${
              activeTab === 'blueprint' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Winner Blueprint
          </button>
          <button
            onClick={() => setActiveTab('readiness')}
            className={`border-b-2 px-4 py-3 transition ${
              activeTab === 'readiness' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            2. CV Readiness Check
          </button>
          <button
            onClick={loadProAdvantage}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-3 transition ${
              activeTab === 'pro' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {!isPro && <Lock className="h-3.5 w-3.5 text-amber-400" />}
            <span>3. Direct Contact & Auto-Kit</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* TAB 1: WINNER BLUEPRINT */}
          {activeTab === 'blueprint' && (
            loadingBlueprint ? (
              <div className="py-12 text-center text-slate-400 animate-pulse">
                Reverse-engineering what actually gets applicants hired at {job.company}...
              </div>
            ) : blueprint ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <h3 className="font-bold text-emerald-300">What Separates Top 1% Hired Applicants</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-200">
                    {(blueprint.differentiators || []).map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <h3 className="font-bold text-sky-300">48-Hour Proof-of-Work Edge</h3>
                  <p className="mt-1 text-slate-300">{blueprint.proof_project_idea}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <h3 className="font-bold text-amber-300">Unspoken Screening Filters</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-300">
                    {(blueprint.hidden_filters || []).map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('readiness')}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Check My CV Readiness</span>
                  </button>
                  <button
                    onClick={() => onSaveToLearningList(job, blueprint)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    <Bookmark className="h-4 w-4" />
                    <span>Save to Learning List</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-slate-400">Unable to load blueprint right now.</p>
            )
          )}

          {/* TAB 2: CV READINESS CHECK */}
          {activeTab === 'readiness' && (
            <div className="space-y-4">
              {!cvResult && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
                  <h3 className="font-bold text-white">Upload Your CV (PDF) for Instant Gap Analysis</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {isPro
                      ? 'Pro Member: Unlimited readiness checks active.'
                      : 'Free Tier: 1 full readiness audit per month.'}
                  </p>

                  <label className="mt-4 flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">

