import 'server-only';

export async function sendEmail(opts: { to: string; subject: string; html: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.warn('RESEND_API_KEY missing'); return; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.ALERT_FROM_EMAIL || 'Remotejowi Alerts <alerts@remotejowi.web.app>',
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    }),
  });
  if (!r.ok) console.error('email failed', await r.text());
}
