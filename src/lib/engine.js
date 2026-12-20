// The matching engine lives with the server code so the app and the server always
// score people the same way. This file just re-exports it for the app.
export * from '../../supabase/functions/_shared/engine.js';
