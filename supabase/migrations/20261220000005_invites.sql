-- Invite tracking: who brought whom to Roomshare (for the blueprint's campus and
-- company ambassadors).
--
-- Everyone has a short invite code made from their id. Invite links look like
-- https://.../?ref=CODE. When someone signs up through one, the app calls
-- claim_invite(code) once. People can only see their own count, never who
-- they invited.
--
-- For you, in Supabase > SQL Editor:   select * from top_inviters;

create or replace function public.invite_code(uid uuid) returns text
language sql immutable set search_path = public as $$
  select substr(md5(uid::text || ':roomshare-invite'), 1, 8);
$$;

create index users_invite_code on public.users (public.invite_code(id));

-- One row per invited person. Only the functions below touch it.
create table public.invites (
  invitee uuid primary key references public.users on delete cascade,
  inviter uuid not null references public.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.invites enable row level security;
create index invites_inviter on public.invites (inviter);

-- Called by the app right after sign-up. Only counts brand-new profiles, only once,
-- and never yourself.
create or replace function public.claim_invite(code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); who uuid;
begin
  if me is null or code is null or length(code) <> 8 then return false; end if;
  if not exists (select 1 from users where id = me and created_at > now() - interval '1 day') then
    return false;
  end if;
  select id into who from users where public.invite_code(id) = lower(code) and status <> 'banned';
  if who is null or who = me then return false; end if;
  insert into invites (invitee, inviter) values (me, who) on conflict (invitee) do nothing;
  return found;
end $$;

-- Your own code and how many people joined with it.
create or replace function public.my_invites() returns table (code text, joined bigint)
language sql stable security definer set search_path = public as $$
  select public.invite_code(auth.uid()), (select count(*) from invites where inviter = auth.uid())
   where auth.uid() is not null;
$$;

revoke all on function public.claim_invite(text), public.my_invites() from public, anon;
grant execute on function public.claim_invite(text), public.my_invites() to authenticated;

-- For the SQL Editor only: your best ambassadors.
create view public.top_inviters with (security_invoker = true) as
  select u.id, u.name, v.company_name as company, count(*) as joined,
         count(*) filter (where i.created_at > now() - interval '7 days') as joined_last_7_days
    from public.invites i
    join public.users u on u.id = i.inviter
    left join public.work_verifications v on v.user_id = u.id and v.verified_at is not null
   group by u.id, u.name, v.company_name
   order by joined desc;
revoke all on public.top_inviters from anon, authenticated;
