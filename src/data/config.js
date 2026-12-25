// The app runs in one of two modes:
// - Real mode (the default): uses the Roomshare Supabase project below. Real
//   sign-in, real people, live chat.
// - Demo mode: everyone else is a sample profile, codes are shown on screen and
//   your data stays on this device. Good for trying it out. Turn it on by putting
//   EXPO_PUBLIC_DEMO=true in a .env file (see .env.example).
//
// The project address and publishable key are safe to ship inside the app: what
// each person can see is controlled by the database rules, not by this key.
// Never put the Supabase SECRET key (or service_role key) here.
const PROJECT_URL = 'https://ftbmkkskraspugxwnxrc.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_VF_G6_w85hh8oE9NkLQ9EQ_ZpyLZvdZ';

const FORCE_DEMO = process.env.EXPO_PUBLIC_DEMO === 'true';

// A .env file can point the app at a different Supabase project.
export const SUPABASE_URL = FORCE_DEMO ? '' : process.env.EXPO_PUBLIC_SUPABASE_URL || PROJECT_URL;
export const SUPABASE_KEY = FORCE_DEMO ? '' : process.env.EXPO_PUBLIC_SUPABASE_KEY || PUBLISHABLE_KEY;
export const IS_DEMO = !(SUPABASE_URL && SUPABASE_KEY);

// The robot check on the email code screen (Cloudflare Turnstile, free). This is its
// "site key", which is safe to share. Empty means the check is off. The matching secret
// key belongs only in Supabase (see "Robot check" in SETUP.md, Part 3).
export const ROBOT_KEY = IS_DEMO ? '' : '';
