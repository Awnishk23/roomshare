// The app runs in one of two modes:
// - Demo mode (no settings needed): everyone else is a sample profile, codes are
//   shown on screen and your data stays on this device. Good for trying it out.
// - Real mode: turned on automatically when the two Supabase settings below are
//   filled in (in the .env file). See SETUP.md.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || '';
export const IS_DEMO = !(SUPABASE_URL && SUPABASE_KEY);
