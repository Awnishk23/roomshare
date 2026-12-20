// Sends one plain-text email. Used by work-email and notify.
//
// Two ways to send, set in Supabase > Edge Functions > Secrets:
// - Free, for testing: a Gmail account with an "app password".
//     SMTP_USER  the Gmail address, e.g. roomshare.team@gmail.com
//     SMTP_PASS  the 16-letter app password (not the normal Gmail password)
//   Gmail sends up to about 500 emails a day and always sends "from" that address.
// - For launch: Resend with your own domain.
//     RESEND_API_KEY, EMAIL_FROM  e.g. "Roomshare <hello@yourdomain.in>"
// Resend is used when its key is set; otherwise Gmail; otherwise nothing is sent.
import nodemailer from 'npm:nodemailer@6';

export function mailReady() {
  return !!(Deno.env.get('RESEND_API_KEY') || (Deno.env.get('SMTP_USER') && Deno.env.get('SMTP_PASS')));
}

// Returns true when the email was handed over for delivery.
export async function sendMail({ to, subject, text }) {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('EMAIL_FROM') || 'Roomshare <onboarding@resend.dev>', to: [to], subject, text }),
    });
    if (!res.ok) console.error('Resend error', res.status, await res.text());
    return res.ok;
  }

  const user = Deno.env.get('SMTP_USER'), pass = Deno.env.get('SMTP_PASS');
  if (!user || !pass) return false;
  // Port 465 (secure): Supabase blocks 25 and 587.
  const transport = nodemailer.createTransport({
    host: Deno.env.get('SMTP_HOST') || 'smtp.gmail.com', port: 465, secure: true,
    auth: { user, pass: pass.replace(/\s+/g, '') },
  });
  try {
    await transport.sendMail({ from: `Roomshare <${user}>`, to, subject, text });
    return true;
  } catch (e) {
    console.error('SMTP error', e?.message || e);
    return false;
  }
}

// The address someone signed in with, or else their verified work email.
// Never shown to other people: only used to send that person their own emails.
export async function emailFor(db, userId) {
  const { data } = await db.auth.admin.getUserById(userId);
  if (data?.user?.email && data.user.email_confirmed_at) return data.user.email;
  const { data: v } = await db.from('work_verifications').select('work_email, verified_at').eq('user_id', userId).maybeSingle();
  return v?.verified_at ? v.work_email : null;
}
