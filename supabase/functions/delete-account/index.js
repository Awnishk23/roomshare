// POST /functions/v1/delete-account
// Deletes the caller's sign-in and, through "on delete cascade", their profile,
// answers, requests and chats. Their profile pictures are files, so they are removed first. Required by India's DPDP Act (right to erasure).
import { serve, json, fail, admin, caller } from '../_shared/server.js';
import { deletePhotos } from '../_shared/photos.js';

serve(async (req) => {
  const db = admin();
  const user = await caller(req, db);
  if (!user) return fail('Please sign in again.', 401);
  await deletePhotos(db, user.id);
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) throw error;
  return json({ deleted: true });
});
