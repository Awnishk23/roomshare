-- Tells the database where the "notify" server function lives, so email alerts
-- can be sent (see poke_notify in the pilot migration). This is the public project
-- address, the same one the app uses in src/data/config.js, so it is not a secret.
-- If you move to a different Supabase project, change the address below.
select vault.create_secret('https://ftbmkkskraspugxwnxrc.supabase.co', 'project_url',
  'Roomshare project address, used by poke_notify to reach the notify function')
where not exists (select 1 from vault.secrets where name = 'project_url');
