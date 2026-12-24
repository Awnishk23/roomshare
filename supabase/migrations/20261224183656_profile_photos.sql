-- Profile pictures.
--
-- Files live in a private storage bucket, in a folder named after the person's id.
-- You can only add, read and remove files in your own folder. Other people never
-- read the bucket: the "matches" function gives them a link that expires, and only
-- for people they are allowed to see (so not after a block).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('profile-photos', 'profile-photos', false, 1048576, '{image/jpeg}');

create policy profile_photos_read_own on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy profile_photos_add_own on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy profile_photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Which file is your picture. The check stops anyone pointing their profile at
-- someone else's file.
alter table public.users
  add column photo_path text check (photo_path ~ ('^' || id::text || '/[a-z0-9]+\.jpg$'));
