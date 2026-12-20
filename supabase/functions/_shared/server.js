// Small helpers shared by the server functions (Supabase Edge Functions, Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

export const fail = (message, status = 400) => json({ error: message }, status);

// Admin client: bypasses row level security, so only use it after checking who
// is calling. Supabase puts these keys into every function automatically
// (new "secret" keys first, older "service_role" key as a fallback).
function secretKey() {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    if (keys.default) return keys.default;
  } catch { /* fall through */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}
export const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL'), secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

// Returns the signed-in user for this request, or null.
export async function caller(req, db) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  return error ? null : data.user;
}

// Wraps a handler with CORS and error handling.
export function serve(handler) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    try {
      return await handler(req);
    } catch (e) {
      console.error(e);
      return fail('Something went wrong. Please try again.', 500);
    }
  });
}
