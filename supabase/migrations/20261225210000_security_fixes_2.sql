-- Fixes from the second security check, December 2026.
--   1. Three guesses per work email code, even when they arrive at the same moment, and
--      three codes a day. The codes are now 4 digits long, so both limits matter.
--   2. Limits on messages, pictures and reports, so one person cannot fill the storage.
--   3. Names cannot hold web links, because names go into emails.
--   4. Dates on messages, reports and accounts always come from the database.
--   5. Password tries are counted per device too, so a stranger cannot lock you out.
--   6. "Did you move in together?" answers are private: the other person cannot read yours.

-- ---------------------------------------------------------------- 1. work email codes

-- Called by the "work-email" function. Counts the guess first and checks it second, in
-- one step, so sending many at once does not help. A right code works once.
-- Returns 'ok', 'wrong', 'none' (no code for this address), 'expired' or 'used up'.
create or replace function public.check_work_code(who uuid, address text, hash text) returns text
language plpgsql security definer set search_path = public as $$
declare c email_codes;
begin
  update email_codes set attempts = attempts + 1
   where user_id = who and email = address and attempts < 3 and expires_at > now()
   returning * into c;
  if found then
    if c.code_hash <> hash then return 'wrong'; end if;
    delete from email_codes where user_id = who;
    return 'ok';
  end if;
  select * into c from email_codes where user_id = who and email = address;
  if not found then return 'none'; end if;
  return case when c.expires_at <= now() then 'expired' else 'used up' end;
end $$;

-- Same as before with 3 codes a day instead of 5, per person and per address. With 3
-- guesses each, that is 9 of the 10,000 possible codes.
create or replace function public.start_work_code(who uuid, address text, hash text) returns integer
language plpgsql security definer set search_path = public as $$
declare left_over integer;
begin
  perform pg_advisory_xact_lock(hashtext('work-code:' || who)); -- one at a time per person
  select ceil(extract(epoch from expires_at - now())) - 600 + 15 into left_over from email_codes where user_id = who;
  if left_over > 0 then return left_over; end if;
  if not take_allowance(limit_key(who), 'work-code', 3) then return -1; end if;
  if not take_allowance(email_key(address), 'work-code-to', 3) then return -1; end if;
  insert into email_codes (user_id, email, code_hash, attempts, expires_at)
    values (who, address, hash, 0, now() + interval '10 minutes')
    on conflict (user_id) do update set email = excluded.email, code_hash = excluded.code_hash,
      attempts = 0, expires_at = excluded.expires_at;
  return 0;
end $$;

-- ---------------------------------------------------------------- 2. limits, and 4. dates

-- At most 30 messages a minute and 500 a day per person.
create or replace function public.on_message_new() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.sent_at := now();
  if new.sender_id is not null then
    if not take_allowance(limit_key(new.sender_id), 'message ' || to_char(now(), 'HH24:MI'), 30) then
      raise exception 'You are sending messages too quickly. Please wait a minute.';
    end if;
    if not take_allowance(limit_key(new.sender_id), 'message', 500) then
      raise exception 'You have sent 500 messages today. Please send more tomorrow.';
    end if;
  end if;
  return new;
end $$;
create trigger messages_limit before insert on public.messages
  for each row execute function public.on_message_new();

-- At most 10 reports a day per person.
create or replace function public.on_report_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select name into new.reported_name from users where id = new.reported_id;
  if not found then raise exception 'This person is not available'; end if;
  if not take_allowance(limit_key(new.reporter_id), 'report', 10) then
    raise exception 'You have reported 10 people today. Please email us if there is more we should know.';
  end if;
  new.reported_keys := person_keys(new.reported_id);
  new.created_at := now();
  return new;
end $$;

-- Pictures: only five file names per person (p1.jpg to p5.jpg, see setPhoto in the app),
-- so nobody can store more than five. Pictures added before this keep working.
drop policy profile_photos_add_own on storage.objects;
create policy profile_photos_add_own on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and name ~ ('^' || (select auth.uid())::text || '/p[1-5]\.jpg$'));

-- The day someone joined counts for invites and for pilot_numbers, so people cannot set it.
create or replace function public.keep_join_date() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  end if;
  return new;
end $$;
create trigger users_keep_join_date before insert or update on public.users
  for each row execute function public.keep_join_date();

-- ---------------------------------------------------------------- 3. names

-- Letters in any language, spaces, and ' - . ( ). No digits or other symbols, no line
-- breaks, and nothing straight after a dot, so a name cannot hold a web link.
-- The same rule as nameOk in src/lib/name.js. Change both together.
create or replace function public.real_name(name text) returns boolean
language sql immutable set search_path = public as $$
  select name !~ '[[:cntrl:]0-9!-&*+,/:-@\[-`{-~\u2028-\u202E\u2066-\u2069\u3002\uFF00-\uFF65]' and name !~ '\.[^ ]';
$$;
update public.users set name = coalesce(nullif(trim(left(regexp_replace(
    regexp_replace(name, '[[:cntrl:]0-9!-&*+,/:-@\[-`{-~\u2028-\u202E\u2066-\u2069\u3002\uFF00-\uFF65]', ' ', 'g'),
    '\.(?=[^ ])', '. ', 'g'), 40)), ''), 'Member')
 where not public.real_name(name);
alter table public.users add constraint users_real_name check (public.real_name(name));

-- ---------------------------------------------------------------- 5. password tries

-- One row per account and device, plus one per account for all devices together.
-- device is a scrambled form of the internet address. Old rows are removed every day.
alter table public.sign_in_tries add column device text not null default 'all';
alter table public.sign_in_tries drop constraint sign_in_tries_pkey;
alter table public.sign_in_tries add primary key (user_id, device);

create or replace function public.count_sign_in_try(who uuid, from_device text) returns integer
language sql security definer set search_path = public as $$
  insert into sign_in_tries as t (user_id, device, tries) values (who, from_device, 1)
    on conflict (user_id, device) do update set
      tries = case when t.since < now() - interval '15 minutes' then 1 else least(t.tries + 1, 1000) end,
      since = case when t.since < now() - interval '15 minutes' then now() else t.since end
    returning tries::integer;
$$;

-- Ten tries per 15 minutes from one device, and 30 from all devices together. Tries that
-- are refused for their own device are not added to the 30, so one person who keeps
-- guessing locks out only themselves.
drop function public.start_sign_in(text);
create function public.start_sign_in(who text, device text default null)
returns table (user_id uuid, email text, allowed boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare u uuid; e text; w text := lower(trim(who));
begin
  if position('@' in w) > 0 then
    select a.id, a.email into u, e from auth.users a where a.email = w and not a.is_sso_user limit 1;
  else
    select a.id, a.email into u, e from usernames x join auth.users a on a.id = x.user_id where x.username = w;
  end if;
  if u is null or e is null then return; end if;
  if count_sign_in_try(u, encode(sha256(convert_to(u::text || coalesce(start_sign_in.device, 'unknown'), 'UTF8')), 'hex')) > 10 then
    return query select u, e, false; return;
  end if;
  return query select u, e, count_sign_in_try(u, 'all') <= 30;
end $$;

-- ---------------------------------------------------------------- 6. private move-in answers

create table public.move_in_answers (
  connection_id bigint not null references public.connections on delete cascade,
  user_id uuid not null references public.users on delete cascade,
  moved boolean not null,
  answered_at timestamptz not null default now(),
  primary key (connection_id, user_id)
);
alter table public.move_in_answers enable row level security;
create policy move_in_answers_read_own on public.move_in_answers for select using (user_id = (select auth.uid()));
revoke insert, update, delete on public.move_in_answers from anon, authenticated;

create or replace function public.set_moved_in(conn_id bigint, moved boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from connections where id = conn_id and status = 'accepted' and me in (from_user, to_user)) then
    raise exception 'Chat not found';
  end if;
  insert into move_in_answers as a (connection_id, user_id, moved) values (conn_id, me, set_moved_in.moved)
    on conflict on constraint move_in_answers_pkey do update set moved = excluded.moved, answered_at = now();
end $$;

-- The shared answer it replaces. Nobody had answered yet when this was written.
alter table public.connections drop column moved_in;

-- Same as before, but each person is asked until they answer, whatever the other one said.
create or replace function public.daily_nudges() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  delete from sign_in_tries where since < now() - interval '1 day';

  for r in
    select id from connections
     where status = 'interested'
       and created_at < now() - interval '2 days' and created_at > now() - interval '7 days'
       and not exists (select 1 from notification_log where key = 'reminder:' || connections.id)
  loop
    perform poke_notify('reminder', r.id); n := n + 1;
  end loop;

  -- One email to each person: id * 2 is the sender of the request, id * 2 + 1 the receiver.
  for r in
    select c.id * 2 + s.side as id
      from connections c cross join (values (0), (1)) s(side)
      cross join lateral (select case when s.side = 0 then c.from_user else c.to_user end as who) p
     where c.status = 'accepted'
       and c.accepted_at < now() - interval '14 days' and c.accepted_at > now() - interval '21 days'
       and not exists (select 1 from move_in_answers a where a.connection_id = c.id and a.user_id = p.who)
       and not exists (select 1 from notification_log where key = 'movein:' || c.id || ':' || p.who)
  loop
    perform poke_notify('movein', r.id); n := n + 1;
  end loop;
  return n;
end $$;

-- Same as before. A pair counts as moved in when either of them says so.
create or replace function public.pilot_numbers()
returns table (metric text, value text, target text)
language sql stable security definer set search_path = public as $$
  with
    signed_in as (select count(*)::numeric n from auth.users),
    profiles as (select count(*)::numeric n from users),
    verified as (select count(*)::numeric n from users u
                 join work_verifications v on v.user_id = u.id and v.verified_at is not null),
    -- people who joined at least 7 days ago, and how many got a mutual accept within 7 days
    old_users as (select id, created_at from users where created_at < now() - interval '7 days'),
    quick as (select count(*)::numeric n from old_users u where exists (
                select 1 from connections c where c.status = 'accepted' and u.id in (c.from_user, c.to_user)
                  and c.accepted_at < u.created_at + interval '7 days')),
    accepted as (select count(*)::numeric n from connections where status = 'accepted'),
    answered as (select count(distinct a.connection_id)::numeric n, count(distinct a.connection_id) filter (where a.moved)::numeric moved
                   from move_in_answers a join connections c on c.id = a.connection_id and c.status = 'accepted'),
    report_count as (select count(*)::numeric n from reports)
  select * from (values
    ('People who signed in', (select n from signed_in)::text, ''),
    ('Finished sign-up (questionnaire done)', (select n from profiles)::text || ' (' ||
      coalesce(round(100 * (select n from profiles) / nullif((select n from signed_in), 0)), 0) || '%)', '60% or more'),
    ('Work email verified', (select n from verified)::text || ' (' ||
      coalesce(round(100 * (select n from verified) / nullif((select n from profiles), 0)), 0) || '%)', '70% or more'),
    ('Mutual accept within 7 days of joining', (select n from quick)::text || ' of ' || (select count(*) from old_users) || ' (' ||
      coalesce(round(100 * (select n from quick) / nullif((select count(*) from old_users), 0)), 0) || '%)', '40% or more'),
    ('Mutual accepts (chats opened)', (select n from accepted)::text, ''),
    ('Mutual accepts that ended in a move-in', (select moved from answered)::text || ' of ' || (select n from answered) || ' answered (' ||
      coalesce(round(100 * (select moved from answered) / nullif((select n from answered), 0)), 0) || '%)', '15% or more'),
    ('Reports per 1,000 chats', coalesce(round(1000 * (select n from report_count) / nullif((select n from accepted), 0), 1), 0)::text, 'Under 5'),
    ('Email alerts sent', (select count(*) from notification_log)::text, '')
  ) as t(metric, value, target);
$$;

-- ---------------------------------------------------------------- who may call what

-- Server only. real_name stays open: the check on names needs it.
revoke all on function public.check_work_code(uuid, text, text), public.on_message_new(), public.keep_join_date(),
  public.count_sign_in_try(uuid, text), public.start_sign_in(text, text) from public, anon, authenticated;
grant execute on function public.check_work_code(uuid, text, text), public.start_sign_in(text, text) to service_role;
