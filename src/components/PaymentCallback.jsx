import React, { useEffect, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { CheckCircle2, Loader2, AlertCircle, ArrowRight } from 'lucide-react';

export default function PaymentCallback({ onContinue }) {
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'pending'

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderTrackingId = params.get('OrderTrackingId');

    if (!orderTrackingId) {
      setStatus('pending');
      return;
    }

    const verify = httpsCallable(getFunctions(), 'verifyPesapalPayment');
    verify({ orderTrackingId })
      .then((res) => {
        if (res.data?.status === 'COMPLETED') {
          setStatus('success');
        } else {
          setStatus('pending');
        }
      })
      .catch(() => setStatus('pending'));
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
        {status === 'verifying' && (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-emerald-400" />
            <h1 className="mt-4 text-xl font-bold">Confirming Remotejowi Pro...</h1>
            <p className="mt-2 text-sm text-slate-400">
              Verifying your payment securely. This takes just a moment.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400">
              REMOTEJOWI PRO ACTIVE
            </span>
            <h1 className="mt-3 text-2xl font-bold text-white">Welcome to Remotejowi Pro!</h1>
            <p className="mt-2 text-sm text-slate-300">
              Your $10/month subscription is confirmed. You now have unlimited CV Readiness Audits, direct hiring decision-maker contacts, and 1-click ATS application kits.
            </p>
            <button
              onClick={onContinue}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-bold text-slate-950 hover:bg-emerald-400"
            >
              <span>Start Applying as a Top Applicant</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        )}

        {status === 'pending' && (
          <>
            <AlertCircle className="mx-auto h-12 w-12 text-amber-400" />
            <h1 className="mt-4 text-xl font-bold">Payment Processing</h1>
            <p className="mt-2 text-sm text-slate-400">
              We are waiting for final confirmation from the payment network. Your Remotejowi Pro access will unlock automatically within a few minutes.
            </p>
            <button
              onClick={onContinue}
              className="mt-6 w-full rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Return to Remotejowi
            </button>
          </>
        )}
      </div>
    </div>
  );
}
