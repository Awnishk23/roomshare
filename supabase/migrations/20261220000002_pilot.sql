-- Roomshare pilot phase.
-- 1. Email sign-in: people can join with an email code while SMS (DLT) is pending,
--    so a profile no longer needs a phone number.
-- 2. Unread chats: remembers when you last read each chat.
-- 3. Email alerts: new requests, accepted requests and new messages are emailed by
--    the "notify" server function. The database pokes it; it re-checks everything.
-- 4. pilot_numbers(): the blueprint's launch metrics, for the Supabase SQL Editor.

-- ---------------------------------------------------------------- 1. email sign-in

alter table public.users alter column phone drop not null;
alter table public.users add column email_alerts boolean not null default true;

-- People who signed in with email have no number to share.
create or replace function public.share_my_number(conn_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p text;
begin
  if not exists (select 1 from connections where id = conn_id and status = 'accepted'
                 and me in (from_user, to_user)) then
    raise exception 'Chat not found';
  end if;
  select phone into p from users where id = me;
  if coalesce(p, '') = '' then
    raise exception 'You signed in with email, so there is no number to share. Type it in the chat if you want to.';
  end if;
  insert into messages (connection_id, sender_id, body, is_system)
    values (conn_id, me, 'My number is +' || regexp_replace(p, '^\+', ''), false);
end $$;

-- ---------------------------------------------------------------- 2. unread chats

create table public.chat_reads (
  user_id uuid not null references public.users on delete cascade,
  connection_id bigint not null references public.connections on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, connection_id)
);
alter table public.chat_reads enable row level security;

create policy chat_reads_select_own on public.chat_reads for select using (user_id = auth.uid());
create policy chat_reads_insert_own on public.chat_reads for insert with check (
  user_id = auth.uid() and exists (
    select 1 from public.connections c where c.id = connection_id and auth.uid() in (c.from_user, c.to_user)));
create policy chat_reads_update_own on public.chat_reads for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.connections c where c.id = connection_id and auth.uid() in (c.from_user, c.to_user)));

-- ---------------------------------------------------------------- 3. email alerts

create extension if not exists pg_net with schema extensions;

-- What the notify function already emailed (stops duplicates and floods).
-- Only the server reads or writes it: row level security on, no policies.
create table public.notification_log (
  key text primary key,
  user_id uuid references auth.users on delete cascade,
  sent_at timestamptz not null default now()
);
alter table public.notification_log enable row level security;

-- Calls the notify function. It needs the project address, stored once in the
-- vault (Claude does this; see SETUP.md). Never blocks a request or a message.
create or replace function public.poke_notify(kind text, row_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare base text;
begin
  select decrypted_secret into base from vault.decrypted_secrets where name = 'project_url';
  if base is null then return; end if;
  perform net.http_post(
    url := base || '/functions/v1/notify',
    body := jsonb_build_object('type', kind, 'id', row_id),
    headers := '{"Content-Type": "application/json"}'::jsonb);
exception when others then
  raise warning 'notify skipped: %', sqlerrm;
end $$;

create or replace function public.on_connection_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.status = 'interested' then
    perform poke_notify('request', new.id);
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status is distinct from 'accepted' then
    perform poke_notify('accepted', new.id);
  end if;
  return null;
end $$;

create or replace function public.on_message_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.is_system then perform poke_notify('message', new.id); end if;
  return null;
end $$;

create trigger connections_notify after insert or update of status on public.connections
  for each row execute function public.on_connection_change();
create trigger messages_notify after insert on public.messages
  for each row execute function public.on_message_insert();

revoke all on function public.poke_notify(text, bigint), public.on_connection_change(),
  public.on_message_insert() from public, anon, authenticated;

-- ---------------------------------------------------------------- 4. pilot numbers

-- Run in Supabase > SQL Editor:  select * from pilot_numbers();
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
    answered as (select count(*)::numeric n from connections where status = 'accepted' and moved_in is not null),
    moved as (select count(*)::numeric n from connections where moved_in),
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
    ('Mutual accepts that ended in a move-in', (select n from moved)::text || ' of ' || (select n from answered) || ' answered (' ||
      coalesce(round(100 * (select n from moved) / nullif((select n from answered), 0)), 0) || '%)', '15% or more'),
    ('Reports per 1,000 chats', coalesce(round(1000 * (select n from report_count) / nullif((select n from accepted), 0), 1), 0)::text, 'Under 5'),
    ('Email alerts sent', (select count(*) from notification_log)::text, '')
  ) as t(metric, value, target);
$$;
revoke all on function public.pilot_numbers() from public, anon, authenticated;
