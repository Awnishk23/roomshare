// POST /functions/v1/account
// { action: 'sign-in', who, password }    -> who is a username or an email. Returns a session.
// { action: 'save', username, password }  -> signed in: sets your username and password.
//                                            Returns a fresh session, because a new password
//                                            signs out every device. With a username already
//                                            made, an empty password keeps the current one
//                                            and returns { saved: true }.
//
// Sign-in goes through here because Supabase itself only knows emails: the username
// is matched to an email on the server, and that email is never sent back.
import { serve, json, fail, admin, caller } from '../_shared/server.js';

const WRONG = 'That username and password do not match an account. Check the username too, or type your email there instead. Forgot either one? Sign in with an email code and we will show you your username.';

const must = ({ data, error }) => { if (error) throw error; return data; };

// The internet address a request comes from, so tries can be counted per device. Cloudflare,
// in front of Supabase, sets it and callers cannot fake it. One home or phone often has
// many of the longer (IPv6) addresses, which share their first half.
function device(req) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  return (ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip) || null;
}

// Checks a password with Supabase Auth. Uses its own client, because signing in
// changes who a client acts as. Returns { session } or { error }.
async function passwordSession(email, password) {
  const { data, error } = await admin().auth.signInWithPassword({ email, password });
  if (error) return { error };
  return { session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } };
}

serve(async (req) => {
  const db = admin();
  const body = await req.json().catch(() => ({}));
  const password = String(body.password || '');

  if (body.action === 'sign-in') {
    const who = String(body.who || '').slice(0, 254);
    if (!who.trim() || !password) return fail('Enter your username and password.');
    const [account] = must(await db.rpc('start_sign_in', { who, device: device(req) }));
    if (!account) return fail(WRONG, 401);
    if (!account.allowed) return fail('Too many wrong tries. Wait 15 minutes, or use an email code instead.', 429);
    const { session, error } = await passwordSession(account.email, password);
    if (error?.code === 'invalid_credentials') return fail(WRONG, 401);
    if (error?.status === 429) return fail('Roomshare is busy right now. Please try again in a minute.', 429);
    if (error) throw error;
    must(await db.rpc('clear_sign_in_tries', { who: account.user_id }));
    return json({ session });
  }

  if (body.action === 'save') {
    const user = await caller(req, db);
    if (!user) return fail('Please sign in again.', 401);
    if (!user.email) return fail('Your account has no email, so it cannot have a password.');

    const had = must(await db.from('usernames').select('username').eq('user_id', user.id).maybeSingle())?.username;
    const wanted = String(body.username || '').trim().toLowerCase() || had || '';
    if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(wanted)) {
      return fail('Usernames are 3 to 20 characters: letters, numbers, dots and underscores.');
    }
    const keepPassword = !!had && !password;
    if (!keepPassword && password.length < 8) return fail('Use at least 8 characters for your password.');
    if (new TextEncoder().encode(password).length > 72) return fail('That password is too long. Use up to 72 characters.');

    if (wanted !== had) {
      const got = must(await db.rpc('claim_username', { who: user.id, wanted }));
      if (!got) return fail('That username is taken. Please try another one.', 409);
    }
    if (keepPassword) return json({ saved: true });

    const { error } = await db.auth.admin.updateUserById(user.id, { password });
    if (error) {
      if (!had) await db.rpc('release_username', { who: user.id });
      else if (wanted !== had) await db.rpc('claim_username', { who: user.id, wanted: had });
      if (error.code === 'weak_password') return fail('That password is too easy to guess. Please try a stronger one.');
      throw error;
    }
    must(await db.rpc('clear_sign_in_tries', { who: user.id }));
    const { session } = await passwordSession(user.email, password);
    return json({ session: session || null });
  }

  return fail('Unknown action');
});
