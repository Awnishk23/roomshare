// Profile pictures are private files, so other people see them through links that expire.
export const PHOTO_BUCKET = 'profile-photos';
const LINK_SECONDS = 6 * 60 * 60; // keep above REUSE_MS in src/components/ui.js

// Returns { userId: link } for the profiles that have a picture. A problem here only
// means initials are shown instead, so it never stops matches from loading.
export async function photoLinks(db, profiles) {
  const withPhoto = profiles.filter((p) => p.photoPath && p.status !== 'banned');
  if (!withPhoto.length) return {};
  const { data, error } = await db.storage.from(PHOTO_BUCKET).createSignedUrls(withPhoto.map((p) => p.photoPath), LINK_SECONDS);
  if (error) { console.error('photo links', error); return {}; }
  const byPath = Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
  return Object.fromEntries(withPhoto.map((p) => [p.id, byPath[p.photoPath] || null]));
}

// Removes every picture a person has uploaded.
export async function deletePhotos(db, userId) {
  const bucket = db.storage.from(PHOTO_BUCKET);
  for (;;) {
    const { data, error } = await bucket.list(userId, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const { data: removed, error: failed } = await bucket.remove(data.map((f) => `${userId}/${f.name}`));
    if (failed) throw failed;
    if (!removed.length) throw new Error('Could not remove pictures');
  }
}
