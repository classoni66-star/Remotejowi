const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { GoogleGenAI } = require('@google/genai');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Helper: Verify Pro status (includes secret dev bypass flag passed from verified dev session)
async function checkUserProStatus(uid, devBypassToken) {
  if (devBypassToken && devBypassToken === process.env.DEV_BYPASS_PIN) return true;
  const userSnap = await db.collection('users').doc(uid).get();
  return userSnap.exists && userSnap.data().isPro === true;
}

// ENDPOINT 1: Winner Blueprint Engine (Cached per job in Firestore so repeat views cost $0)
exports.getWinnerBlueprint = onCall({ enforceAppCheck: false }, async (request) => {
  const { jobId, title, company, description } = request.data;
  if (!jobId || !title || !company) {
    throw new HttpsError('invalid-argument', 'Missing job details.');
  }

  // Return cached blueprint if already generated for this job
  const cacheRef = db.collection('blueprints').doc(jobId);
  const cached = await cacheRef.get();
  if (cached.exists) return cached.data();

  const prompt = `
Analyze this remote role: "${title}" at "${company}".
Use Google Search to inspect public employee profiles, engineering/company blogs, and case studies for "${company}" to reverse-engineer what actually separates the top 1% of hired candidates from rejected ones.

Job Description Excerpt:
${(description || '').slice(0, 2500)}

Return ONLY valid JSON matching this exact structure:
{
  "differentiators": ["3 concrete proof-of-work signals or traits of people actually hired here"],
  "hidden_filters": ["2 unspoken screening criteria recruiters use for this role"],
  "proof_project_idea": "1 specific 48-hour portfolio project a candidate can build to stand out",
  "verified_sources": [{"label": "Source title", "url": "Verified URL from search"}]
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json'
    }
  });

  const blueprint = JSON.parse(response.text);
  await cacheRef.set({ ...blueprint, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  return blueprint;
});

// ENDPOINT 2: Native PDF CV Readiness Audit (Server-Enforced 1 Free Check / Month)
exports.evaluateCvReadiness = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in with Google to run a CV check.');
  }

  const uid = request.auth.uid;
  const { pdfBase64, jobTitle, company, blueprint, devBypassToken } = request.data;
  if (!pdfBase64) throw new HttpsError('invalid-argument', 'Missing CV PDF file.');

  const isPro = await checkUserProStatus(uid, devBypassToken);
  const currentMonth = new Date().toISOString().slice(0, 7); // e.g. "2026-12"
  const userRef = db.collection('users').doc(uid);

  // Atomic Firestore transaction to enforce 1 free check/month
  await db.runTransaction(async (tx) => {
    const userDoc = await tx.get(userRef);
    const data = userDoc.exists ? userDoc.data() : {};
    const usedThisMonth = data.last_check_month === currentMonth ? (data.free_checks_used_this_month || 0) : 0;

    if (!isPro && usedThisMonth >= 1) {
      throw new HttpsError('resource-exhausted', 'FREE_LIMIT_REACHED');
    }

    tx.set(
      userRef,
      {
        last_check_month: currentMonth,
        free_checks_used_this_month: usedThisMonth + 1,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );
  });

  // Single-call Native PDF Analysis (GDPR compliant: PDF is never saved to storage)
  const prompt = `
Evaluate the attached candidate CV PDF against the Winner Blueprint for "${jobTitle}" at "${company}".
Winner Blueprint Context: ${JSON.stringify(blueprint)}

Return ONLY valid JSON:
{
  "readiness_score": <integer 0-100>,
  "verdict": "<1-sentence honest assessment of where they stand today>",
  "matched_strengths": ["2-3 verified strengths from their CV"],
  "tasks": [
    {
      "step_id": "t1",
      "action": "<Specific actionable fix or proof-of-work task>",
      "score_boost": <integer 5-15>
    }
  ],
  "extracted_skills": ["Top 10 normalized skills for Top Applicant Alerts"]
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: [
      { inlineData: { mimeType: 'application/pdf', data: pdfBase64 } },
      { text: prompt }
    ],
    config: { responseMimeType: 'application/json' }
  });

  const auditResult = JSON.parse(response.text);

  // Save normalized skills for deterministic Top Applicant Alerts (discarding raw PDF)
  await userRef.set(
    { alert_skills: auditResult.extracted_skills || [] },
    { merge: true }
  );

  return auditResult;
});

// ENDPOINT 3: Pro Unfair Advantage (Direct Hiring Manager Contact + 1-Click ATS Kit)
exports.getProUnfairAdvantage = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }
  const { jobTitle, company, matchedStrengths, devBypassToken } = request.data;
  const isPro = await checkUserProStatus(request.auth.uid, devBypassToken);

  if (!isPro) {
    throw new HttpsError('permission-denied', 'PRO_REQUIRED');
  }

  const prompt = `
Find the most likely hiring decision-maker (Engineering/Team Lead, Department Head, Founder, or Tech Recruiter) for "${jobTitle}" at "${company}" using Google Search. Do NOT invent names or URLs.
Also generate a tailored 3-sentence cold outreach message and a 1-click ATS "Why do you want to work here?" answer using these candidate strengths: ${(matchedStrengths || []).join(', ')}.

Return ONLY valid JSON:
{
  "contact_name": "<Full Name or 'No public contact found'>",
  "contact_title": "<Exact Role at Company>",
  "profile_url": "<Verified LinkedIn/X/GitHub URL or ''>",
  "outreach_note": "<3-sentence direct message>",
  "ats_why_us_answer": "<Concise 4-sentence tailored answer ready to paste into Greenhouse/Lever/Ashby>"
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json'
    }
  });

  return JSON.parse(response.text);
});

const pesapal = require('./pesapal');
exports.createPesapalOrder = pesapal.createPesapalOrder;
exports.verifyPesapalPayment = pesapal.verifyPesapalPayment;
exports.pesapalIpnWebhook = pesapal.pesapalIpnWebhook;
});
