-- Lets people change their username. claim_username used to keep the first one.
-- Returns the username the account now has, or null when someone else uses it.
create or replace function public.claim_username(who uuid, wanted text) returns text
language plpgsql security definer set search_path = public as $$
declare have text;
begin
  insert into usernames (user_id, username) values (who, lower(trim(wanted)))
    on conflict (user_id) do update set username = excluded.username
    returning username into have;
  return have;
exception when unique_violation then
  return null;
end $$;
