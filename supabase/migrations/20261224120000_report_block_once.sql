-- Reporting and blocking fixes.
-- 1. One person can report another person only once.
-- 2. Blocked people list, and unblocking.

-- ---------------------------------------------------------------- 1. one report per person

-- Reports sent before this rule existed may be repeats. They are kept and only
-- marked, so nothing is deleted. New reports can never be marked as repeats.
alter table public.reports add column is_repeat boolean not null default false;
update public.reports r set is_repeat = true
 where exists (select 1 from public.reports x
                where x.reporter_id = r.reporter_id and x.reported_id = r.reported_id and x.id < r.id);
create unique index reports_once on public.reports (reporter_id, reported_id) where not is_repeat;

drop policy reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert
  with check (reporter_id = auth.uid() and reported_id <> auth.uid() and not is_repeat and status = 'open');

-- Lets the app show "Reported" on people you already reported.
create or replace function public.has_reported(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from reports where reporter_id = auth.uid() and reported_id = target);
$$;

-- Same view as before, but repeats no longer add to "reports_against_them".
create or replace view public.reports_to_review with (security_invoker = true) as
  select r.id, r.created_at, r.reason,
         r.reported_id, reported.name as reported_name, reported.status as reported_status,
         (select count(*) from public.reports x where x.reported_id = r.reported_id and not x.is_repeat) as reports_against_them,
         r.reporter_id, reporter.name as reporter_name
    from public.reports r
    left join public.users reported on reported.id = r.reported_id
    left join public.users reporter on reporter.id = r.reporter_id
   where r.status = 'open'
   order by r.created_at desc;

-- ---------------------------------------------------------------- 2. unblocking

-- Blocking closes the request or chat between two people. This remembers what it
-- was, so unblocking can bring it back. It lives here, not on connections, because
-- the other person can read connections and must not learn they were blocked.
alter table public.blocks add column previous_status text
  check (previous_status in ('interested', 'accepted'));
update public.blocks b set previous_status = 'accepted'
 where exists (select 1 from public.connections c
                where c.status = 'declined' and c.accepted_at is not null
                  and b.blocker_id in (c.from_user, c.to_user) and b.blocked_id in (c.from_user, c.to_user));

create or replace function public.block_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or target = me then raise exception 'Not allowed'; end if;
  insert into blocks (blocker_id, blocked_id, previous_status)
    values (me, target, (select c.status from connections c
                          where c.status <> 'declined' and me in (c.from_user, c.to_user) and target in (c.from_user, c.to_user)
                          limit 1))
    on conflict do nothing;
  update connections set status = 'declined'
   where (from_user = me and to_user = target) or (from_user = target and to_user = me);
end $$;

create or replace function public.unblock_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); was text;
begin
  delete from blocks where blocker_id = me and blocked_id = target returning previous_status into was;
  if was is null then return; end if;
  -- They blocked you too: stay closed, and let their unblock bring the chat back.
  update blocks set previous_status = was where blocker_id = target and blocked_id = me;
  if found then return; end if;
  -- Banned people's chats stay closed.
  if exists (select 1 from users where id in (me, target) and status = 'banned') then return; end if;
  update connections set status = was
   where status = 'declined' and me in (from_user, to_user) and target in (from_user, to_user);
end $$;

-- The people you blocked, newest first..
create or replace function public.my_blocks() returns table (id uuid, name text)
language sql stable security definer set search_path = public as $$
  select u.id, u.name from blocks b join users u on u.id = b.blocked_id
   where b.blocker_id = auth.uid() order by b.created_at desc;
$$;

revoke all on function public.has_reported(uuid), public.unblock_user(uuid), public.my_blocks() from public, anon;
grant execute on function public.has_reported(uuid), public.unblock_user(uuid), public.my_blocks() to authenticated;
