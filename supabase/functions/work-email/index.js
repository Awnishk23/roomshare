// POST /functions/v1/work-email
// { action: 'send', email }        -> emails a 6-digit code to a work address
// { action: 'verify', email, code } -> checks it and gives the "Verified at <Company>" badge
// { action: 'from-sign-in' }        -> if you signed in with a company email, that already
//                                     proves it is yours, so you get the badge straight away
// Both answer { verified: true, company }, or { verified: false, waiting: true, domain }
// when the company is not on the approved list yet (company_domains; see SETUP.md).
//
// Settings (Supabase > Edge Functions > Secrets):
//   SMTP_USER + SMTP_PASS, or RESEND_API_KEY + EMAIL_FROM: how emails are sent
//                    (see _shared/mail.js)
//   DEV_SHOW_CODES   set to "true" ONLY while testing: the code is shown in the app
//                    instead of being emailed. Remove before launch.
import { serve, json, fail, admin, caller } from '../_shared/server.js';
import { companyFromEmail } from '../_shared/engine.js';
import { mailReady, sendMail } from '../_shared/mail.js';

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
    return json(await confirm(db, user.id, signedInWith, c));
  }

  const clean = String(email).trim().toLowerCase();
  const company = companyFromEmail(clean);
  if (!company.ok) return fail(company.reason + (company.free ? '. Use your company email, or skip for now.' : '.'));

  if (action === 'send') {
    const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    // The database checks the 15 second wait (CODE_WAIT in src/data/account.js) and the daily limit.
    const { data: left, error } = await db.rpc('start_work_code', { who: user.id, address: clean, hash: await sha256(user.id + otp) });
    if (error) throw error;
    if (left > 0) return fail(`Please wait ${left} seconds before asking for another code.`, 429);
    if (left < 0) return fail('That is all the codes for today. Please try again tomorrow.', 429);

    if (Deno.env.get('DEV_SHOW_CODES') === 'true') return json({ sent: true, devCode: otp });

    if (!mailReady()) return fail('Work email sending is not set up yet. Skip for now.', 503);
    const ok = await sendMail({
      to: clean,
      subject: `Your Roomshare code is ${otp}`,
      text: `Your Roomshare work email code is ${otp}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`,
    });
    if (!ok) return fail('We could not send the email. Check the address and try again.', 502);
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
    const result = await confirm(db, user.id, clean, company);
    await db.from('email_codes').delete().eq('user_id', user.id);
    return result.error ? fail(result.error, 409) : json(result);
  }

  return fail('Unknown action');
});

// Saves a work email its owner has proved is theirs, and gives the "Verified at <Company>"
// badge if the company is approved. Returns what the app needs to know.
async function confirm(db, userId, email, { domain, company }) {
  const { data, error } = await db.rpc('confirm_work_email', { who: userId, email, email_domain: domain, guess: company });
  if (error) throw error;
  const r = data[0];
  if (r.result === 'verified') return { verified: true, company: r.company };
  if (r.result === 'waiting') return { verified: false, waiting: true, domain };
  return { verified: false, error: r.result === 'taken' ? 'Another account already has a badge from this work email.' : 'This email cannot be used on Roomshare.' };
}
