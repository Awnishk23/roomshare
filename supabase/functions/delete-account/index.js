// POST /functions/v1/delete-account
// Deletes the caller's sign-in and, through "on delete cascade", their profile,
// answers, requests and chats. Required by India's DPDP Act (right to erasure).
import { serve, json, fail, admin, caller } from '../_shared/server.js';

serve(async (req) => {
  const db = admin();
  const user = await caller(req, db);
  if (!user) return fail('Please sign in again.', 401);
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) throw error;
  return json({ deleted: true });
});
