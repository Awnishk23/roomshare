// POST /functions/v1/work-email
// { action: 'send', email }        -> emails a 6-digit code to a work address
// { action: 'verify', email, code } -> checks it and gives the "Verified at <Company>" badge
// { action: 'from-sign-in' }        -> if you signed in with a company email, that already
//                                     proves it is yours, so you get the badge straight away
//
// Settings (Supabase > Edge Functions > Secrets):
//   RESEND_API_KEY   your Resend key (https://resend.com)
//   EMAIL_FROM       e.g. "Roomshare <verify@yourdomain.in>" (a domain you verified in Resend)
//   DEV_SHOW_CODES   set to "true" ONLY while testing: the code is shown in the app
//                    instead of being emailed. Remove before launch.
import { serve, json, fail, admin, caller } from '../_shared/server.js';
import { companyFromEmail } from '../_shared/engine.js';

const TEN_MIN = 10 * 60 * 1000;

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  const db = admin();
  const user = await caller(req, db);
  if (!user) return fail('Please sign in again.', 401);
  const { action, email = '', code = '' } = await req.json().catch(() => ({}));

  if (action === 'from-sign-in') {
    const signedInWith = String(user.email || '').toLowerCase();
    const c = companyFromEmail(signedInWith);
    if (!signedInWith || !user.email_confirmed_at || !c.ok) return json({ verified: false });
    return json({ verified: true, company: await markVerified(db, user.id, signedInWith, c) });
  }

  const clean = String(email).trim().toLowerCase();
  const company = companyFromEmail(clean);
  if (!company.ok) return fail(company.reason + (company.free ? '. Use your company email, or skip for now.' : '.'));

  if (action === 'send') {
    const { data: prev } = await db.from('email_codes').select('expires_at').eq('user_id', user.id).maybeSingle();
    if (prev && new Date(prev.expires_at).getTime() - Date.now() > TEN_MIN - 60 * 1000) {
      return fail('Please wait a minute before asking for another code.', 429);
    }
    const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    const { error } = await db.from('email_codes').upsert({
      user_id: user.id, email: clean, code_hash: await sha256(user.id + otp), attempts: 0,
      expires_at: new Date(Date.now() + TEN_MIN).toISOString(),
    });
    if (error) throw error;

    if (Deno.env.get('DEV_SHOW_CODES') === 'true') return json({ sent: true, devCode: otp });

    const key = Deno.env.get('RESEND_API_KEY');
    if (!key) return fail('Work email sending is not set up yet. Skip for now.', 503);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('EMAIL_FROM') || 'Roomshare <onboarding@resend.dev>',
        to: [clean],
        subject: `Your Roomshare code is ${otp}`,
        text: `Your Roomshare work email code is ${otp}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`,
      }),
    });
    if (!res.ok) {
      console.error('Resend error', res.status, await res.text());
      return fail('We could not send the email. Check the address and try again.', 502);
    }
    return json({ sent: true });
  }

  if (action === 'verify') {
    const { data: row } = await db.from('email_codes').select('*').eq('user_id', user.id).maybeSingle();
    if (!row || row.email !== clean) return fail('Ask for a new code first.');
    if (new Date(row.expires_at) < new Date()) return fail('That code has expired. Ask for a new one.');
    if (row.attempts >= 5) return fail('Too many wrong tries. Ask for a new code.');
    if ((await sha256(user.id + String(code).trim())) !== row.code_hash) {
      await db.from('email_codes').update({ attempts: row.attempts + 1 }).eq('user_id', user.id);
      return fail('That code does not match.');
    }
    const companyName = await markVerified(db, user.id, clean, company);
    await db.from('email_codes').delete().eq('user_id', user.id);
    return json({ verified: true, company: companyName });
  }

  return fail('Unknown action');
});

// Saves the "Verified at <Company>" badge and returns the company name shown.
async function markVerified(db, userId, email, company) {
  const { data: known } = await db.from('company_domains').select('company_name').eq('domain', company.domain).maybeSingle();
  const companyName = known?.company_name || company.company;
  const { error } = await db.from('work_verifications').upsert({
    user_id: userId, work_email: email, company_name: companyName, domain: company.domain,
    verified_at: new Date().toISOString(),
  });
  if (error) throw error;
  return companyName;
}
