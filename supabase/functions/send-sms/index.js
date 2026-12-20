// Supabase "Send SMS" auth hook that delivers phone sign-in codes through MSG91,
// which is cheaper for Indian numbers and handles DLT rules.
// You only need this at launch. While testing, use Supabase "test phone numbers".
//
// Setup (see SETUP.md, step 9):
//   1. In MSG91, create an OTP/Flow template approved under DLT with a variable
//      named "otp", for example: "Your Roomshare code is ##otp##".
//   2. Secrets: MSG91_AUTH_KEY, MSG91_TEMPLATE_ID, SEND_SMS_HOOK_SECRET
//      (the last one is shown when you enable the hook in Supabase).
//   3. Supabase > Authentication > Hooks > Send SMS hook > HTTPS -> this function's URL.
//   4. Deploy with:  npx supabase functions deploy send-sms --no-verify-jwt
import { Webhook } from 'npm:standardwebhooks@1.0.0';

Deno.serve(async (req) => {
  const payload = await req.text();
  const secret = (Deno.env.get('SEND_SMS_HOOK_SECRET') || '').replace('v1,whsec_', '');
  try {
    const { user, sms } = new Webhook(secret).verify(payload, Object.fromEntries(req.headers));
    const res = await fetch('https://control.msg91.com/api/v5/flow', {
      method: 'POST',
      headers: { authkey: Deno.env.get('MSG91_AUTH_KEY'), 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        template_id: Deno.env.get('MSG91_TEMPLATE_ID'),
        short_url: '0',
        recipients: [{ mobiles: String(user.phone).replace(/^\+/, ''), otp: sms.otp }],
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.type === 'error') {
      console.error('MSG91 error', res.status, body);
      return new Response(JSON.stringify({ error: { http_code: 500, message: 'Could not send SMS' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('{}', { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: { http_code: 401, message: 'Invalid hook request' } }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
});
