-- Username and password sign-in.
-- Passwords are kept (hashed) by Supabase Auth, never here. This file adds the
-- username that goes with them. Only the "account" server function writes it, and
-- usernames are never shown to other people.

create table public.usernames (
  user_id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9][a-z0-9_.]{2,19}$'),
  created_at timestamptz not null default now()
);
alter table public.usernames enable row level security;
create policy usernames_read_own on public.usernames for select using (user_id = auth.uid());
revoke insert, update, delete on public.usernames from anon, authenticated;

-- Counts recent password tries per account, so nobody can keep guessing.
-- Only the server reads or writes it: row level security on, no policies.
create table public.sign_in_tries (
  user_id uuid primary key references auth.users on delete cascade,
  tries smallint not null default 0,
  since timestamptz not null default now()
);
alter table public.sign_in_tries enable row level security;

-- Called by the "account" function before it checks a password. Finds the account
-- for a username or email and counts the try. Ten tries per 15 minutes are allowed.
-- Returns no row when there is no such account.
create or replace function public.start_sign_in(who text)
returns table (user_id uuid, email text, allowed boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare u uuid; e text; n smallint; w text := lower(trim(who));
begin
  if position('@' in w) > 0 then
    select a.id, a.email into u, e from auth.users a where a.email = w and not a.is_sso_user limit 1;
  else
    select a.id, a.email into u, e from usernames x join auth.users a on a.id = x.user_id where x.username = w;
  end if;
  if u is null or e is null then return; end if;

  insert into sign_in_tries as t (user_id, tries) values (u, 1)
    on conflict (user_id) do update set
      tries = case when t.since < now() - interval '15 minutes' then 1 else least(t.tries + 1, 1000) end,
      since = case when t.since < now() - interval '15 minutes' then now() else t.since end
    returning t.tries into n;
  return query select u, e, n <= 10;
end $$;

-- Called after a correct password, or after a new password is set.
create or replace function public.clear_sign_in_tries(who uuid) returns void
language sql security definer set search_path = public as $$
  delete from sign_in_tries where user_id = who;
$$;

-- Gives an account its username. Returns the username the account now has, or
-- null when someone else already uses the one asked for. An account keeps its
-- first username.
create or replace function public.claim_username(who uuid, wanted text) returns text
language plpgsql security definer set search_path = public as $$
declare have text;
begin
  insert into usernames (user_id, username) values (who, lower(trim(wanted))) on conflict do nothing;
  select username into have from usernames where user_id = who;
  return have;
end $$;

-- Undoes claim_username when saving the password failed.
create or replace function public.release_username(who uuid) returns void
language sql security definer set search_path = public as $$
  delete from usernames where user_id = who;
$$;

revoke all on function public.start_sign_in(text), public.clear_sign_in_tries(uuid),
  public.claim_username(uuid, text), public.release_username(uuid) from public, anon, authenticated;
grant execute on function public.start_sign_in(text), public.clear_sign_in_tries(uuid),
  public.claim_username(uuid, text), public.release_username(uuid) to service_role;
