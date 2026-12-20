-- Roomshare database, version 1.
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- (Or, with the Supabase CLI: `npx supabase db push`.)
--
-- Sign-in (phone + one-time code) is handled by Supabase Auth, so there is no
-- password table here. Every table has row level security: a signed-in person can
-- only read and change their own rows. Anything that touches two people
-- (requests, accepting, sharing a number, blocking) goes through the functions at
-- the bottom, which check the rules on the server.

-- ---------------------------------------------------------------- tables

create table public.users (
  id uuid primary key references auth.users on delete cascade,
  phone text unique not null,
  name text not null check (char_length(name) between 1 and 40),
  gender smallint not null check (gender between 0 and 2),         -- 0 woman, 1 man, 2 non-binary
  age_range smallint not null check (age_range between 0 and 3),   -- index into AGES in engine.js
  hometown text,
  languages text[] not null default '{English}',
  city text not null default 'Bengaluru',
  role text check (char_length(role) <= 60),
  bio text check (char_length(bio) <= 240),
  interests text[] not null default '{}',
  status text not null default 'active' check (status in ('active','hidden','banned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Points at auth.users (not public.users) because people verify their work
-- email before they have filled in the rest of their profile.
create table public.work_verifications (
  user_id uuid primary key references auth.users on delete cascade,
  work_email text not null,
  company_name text not null,
  domain text not null,
  verified_at timestamptz
);

-- Optional: nice company names for known email domains (for example
-- 'infosys.com' -> 'Infosys'). Unknown domains still work; the name is guessed.
create table public.company_domains (
  domain text primary key,
  company_name text not null
);

-- One-time codes for work email. Only the server (service role) can read this.
create table public.email_codes (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null,
  code_hash text not null,
  attempts smallint not null default 0,
  expires_at timestamptz not null
);

create table public.preferences (
  user_id uuid primary key references public.users on delete cascade,
  areas text[] not null check (array_length(areas, 1) between 1 and 3),
  budget_band smallint not null check (budget_band between 0 and 3),
  move_in_date date not null,
  housing_status smallint not null check (housing_status between 0 and 2), -- 0 has flat, 1 needs flat, 2 open
  gender_pref smallint not null check (gender_pref in (0, 1)),             -- 0 same gender only, 1 any
  women_only boolean not null default false
);

create table public.answers (
  user_id uuid references public.users on delete cascade,
  question_key text not null,          -- keys from QUESTIONS in engine.js
  answer_value smallint not null,
  importance smallint not null default 1 check (importance in (0, 1, 2)), -- don't care, prefer, dealbreaker
  primary key (user_id, question_key)
);

-- Filled by the "matches" server function each time someone opens their matches.
-- Useful later for analytics (which scores lead to move-ins).
create table public.matches (
  user_a uuid references public.users on delete cascade,
  user_b uuid references public.users on delete cascade,
  score smallint not null,
  top_reasons text[] not null,
  computed_at timestamptz not null default now(),
  primary key (user_a, user_b)
);

create table public.connections (
  id bigint generated always as identity primary key,
  from_user uuid not null references public.users on delete cascade,
  to_user uuid not null references public.users on delete cascade,
  status text not null default 'interested' check (status in ('interested','accepted','declined')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  moved_in boolean,
  unique (from_user, to_user),
  check (from_user <> to_user)
);

create table public.messages (
  id bigint generated always as identity primary key,
  connection_id bigint not null references public.connections on delete cascade,
  sender_id uuid references public.users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_system boolean not null default false,
  sent_at timestamptz not null default now()
);
create index messages_by_connection on public.messages (connection_id, sent_at);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references public.users on delete set null,
  reported_id uuid references public.users on delete cascade,
  reason text not null check (char_length(reason) <= 500),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid references public.users on delete cascade,
  blocked_id uuid references public.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- ---------------------------------------------------------------- row level security

alter table public.users enable row level security;
alter table public.work_verifications enable row level security;
alter table public.company_domains enable row level security;
alter table public.email_codes enable row level security;
alter table public.preferences enable row level security;
alter table public.answers enable row level security;
alter table public.matches enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

-- Your own profile. You cannot ban or un-ban yourself.
create policy users_select_own on public.users for select using (id = auth.uid());
create policy users_insert_own on public.users for insert
  with check (id = auth.uid() and status in ('active','hidden'));
create policy users_update_own on public.users for update
  using (id = auth.uid() and status <> 'banned')
  with check (id = auth.uid() and status in ('active','hidden'));

-- Work verification is written only by the server after the code is checked.
create policy verification_read_own on public.work_verifications for select using (user_id = auth.uid());

create policy prefs_own on public.preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy answers_own on public.answers for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy matches_read_own on public.matches for select using (user_a = auth.uid());

-- Requests: you can see requests you sent or received. Creating and answering
-- them goes through the functions below.
create policy connections_read_own on public.connections for select using (auth.uid() in (from_user, to_user));

-- Chat: only once both people said Interested.
create policy chat_read on public.messages for select using (exists (
  select 1 from public.connections c
  where c.id = connection_id and c.status = 'accepted' and auth.uid() in (c.from_user, c.to_user)));
create policy chat_write on public.messages for insert with check (
  sender_id = auth.uid() and is_system = false and exists (
    select 1 from public.connections c
    where c.id = connection_id and c.status = 'accepted' and auth.uid() in (c.from_user, c.to_user)));

create policy reports_insert_own on public.reports for insert with check (reporter_id = auth.uid());
create policy blocks_read_own on public.blocks for select using (blocker_id = auth.uid());

-- ---------------------------------------------------------------- helpers

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger users_touch before update on public.users
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- actions

-- Tap "Interested". If the other person already said Interested to you,
-- this accepts it and opens the chat straight away.
create or replace function public.send_interest(target uuid) returns public.connections
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c connections;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if target = me then raise exception 'You cannot send a request to yourself'; end if;
  if is_blocked(me, target) then raise exception 'This person is not available'; end if;
  if not exists (select 1 from users where id = target and status = 'active') then
    raise exception 'This person is not available';
  end if;

  select * into c from connections where from_user = target and to_user = me;
  if found then
    if c.status = 'interested' then
      update connections set status = 'accepted', accepted_at = now() where id = c.id returning * into c;
      insert into messages (connection_id, body, is_system) values (c.id, 'You both said Interested. Chat is open.', true);
    end if;
    return c;
  end if;

  insert into connections (from_user, to_user) values (me, target)
    on conflict (from_user, to_user) do update set from_user = excluded.from_user
    returning * into c;
  return c;
end $$;

-- Accept or decline a request someone sent you.
create or replace function public.respond_interest(conn_id bigint, accept boolean) returns public.connections
language plpgsql security definer set search_path = public as $$
declare c connections;
begin
  update connections
     set status = case when accept then 'accepted' else 'declined' end,
         accepted_at = case when accept then now() else null end
   where id = conn_id and to_user = auth.uid() and status = 'interested'
     and not is_blocked(from_user, to_user)
  returning * into c;
  if not found then raise exception 'Request not found'; end if;
  if accept then
    insert into messages (connection_id, body, is_system) values (c.id, 'You both said Interested. Chat is open.', true);
  end if;
  return c;
end $$;

-- Share your phone number in a chat. Numbers are never shown any other way.
create or replace function public.share_my_number(conn_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p text;
begin
  if not exists (select 1 from connections where id = conn_id and status = 'accepted'
                 and me in (from_user, to_user)) then
    raise exception 'Chat not found';
  end if;
  select phone into p from users where id = me;
  insert into messages (connection_id, sender_id, body, is_system)
    values (conn_id, me, 'My number is +' || regexp_replace(p, '^\+', ''), false);
end $$;

-- "Did you move in together?" answer.
create or replace function public.set_moved_in(conn_id bigint, moved boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update connections set moved_in = moved
   where id = conn_id and status = 'accepted' and auth.uid() in (from_user, to_user);
  if not found then raise exception 'Chat not found'; end if;
end $$;

-- Block someone: they disappear from your matches, requests and chats.
create or replace function public.block_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or target = me then raise exception 'Not allowed'; end if;
  insert into blocks (blocker_id, blocked_id) values (me, target) on conflict do nothing;
  update connections set status = 'declined'
   where (from_user = me and to_user = target) or (from_user = target and to_user = me);
end $$;

revoke all on function public.send_interest(uuid), public.respond_interest(bigint, boolean),
  public.share_my_number(bigint), public.set_moved_in(bigint, boolean), public.block_user(uuid),
  public.is_blocked(uuid, uuid) from public, anon;
grant execute on function public.send_interest(uuid), public.respond_interest(bigint, boolean),
  public.share_my_number(bigint), public.set_moved_in(bigint, boolean), public.block_user(uuid)
  to authenticated;

-- ---------------------------------------------------------------- live updates

-- Lets the app receive new chat messages and requests instantly.
alter publication supabase_realtime add table public.messages, public.connections;
