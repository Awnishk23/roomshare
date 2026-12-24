-- Fixes from the December 2026 security check.
--   1. Bans hold: banned people cannot send or accept requests, cannot come back
--      with the same email, and reports about them outlive their account.
--   2. Gender cannot be changed after sign-up (only from the SQL Editor).
--   3. The Verified badge needs a company on the approved list (company_domains),
--      and each work email gives a badge to one account only.
--   4. Requests, and opening someone's profile, follow the same privacy rules as Matches.
--   5. Blocks still hold when the blocked person deletes their account and rejoins.
--   6. Daily limits on requests and work email codes.
--   7. Size limits on every profile field, and only real answers.
--
-- For you, in Supabase > SQL Editor:
--   select * from companies_to_approve;               -- companies people are waiting on
--   select approve_company('acme.in', 'Acme');        -- add one; waiting people get the badge
--   select ban_user('<reported_id>');                 -- also works after they delete their account
--   select unban_user('<reported_id>');               -- undo a ban

-- ---------------------------------------------------------------- recognising an email again

-- A scrambled form of an email address, so a ban or block can recognise it without
-- keeping the address. "+tags" are ignored, and so are dots in Gmail addresses,
-- because they all reach the same inbox.
create or replace function public.email_key(e text) returns text
language sql immutable set search_path = public as $$
  with p as (
    select regexp_replace(regexp_replace(lower(trim(e)), '@[^@]*$', ''), '\+.*$', '') as box,
           substring(lower(trim(e)) from '[^@]+$') as dom
     where position('@' in e) > 1
  )
  select encode(sha256(convert_to(
    case when dom in ('gmail.com', 'googlemail.com') then replace(box, '.', '') || '@gmail.com' else box || '@' || dom end,
    'UTF8')), 'hex') from p;
$$;

-- Everything we can recognise a person by: sign-in email and confirmed work email.
alter table public.work_verifications add column confirmed_at timestamptz;
update public.work_verifications set confirmed_at = verified_at;

create or replace function public.person_keys(who uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct k), '{}') from (
    select email_key(email) k from auth.users where id = who
    union all
    select email_key(work_email) from work_verifications where user_id = who and confirmed_at is not null
  ) x where k is not null;
$$;

-- ---------------------------------------------------------------- 1. bans

create table public.banned_emails (
  email_key text primary key,
  banned_id uuid not null,           -- not a link: the account may be deleted
  banned_at timestamptz not null default now()
);
alter table public.banned_emails enable row level security;

insert into public.banned_emails (email_key, banned_id)
  select k, u.id from public.users u, unnest(public.person_keys(u.id)) k where u.status = 'banned'
  on conflict do nothing;

-- Reports keep who they were about, even after that person deletes their account.
alter table public.reports drop constraint reports_reported_id_fkey;
alter table public.reports add column reported_name text, add column reported_keys text[] not null default '{}';
update public.reports r set reported_name = u.name, reported_keys = public.person_keys(u.id)
  from public.users u where u.id = r.reported_id;

create or replace function public.on_report_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select name into new.reported_name from users where id = new.reported_id;
  if not found then raise exception 'This person is not available'; end if;
  new.reported_keys := person_keys(new.reported_id);
  return new;
end $$;
create trigger reports_fill before insert on public.reports
  for each row execute function public.on_report_insert();

create or replace view public.reports_to_review with (security_invoker = true) as
  select r.id, r.created_at, r.reason,
         r.reported_id, coalesce(reported.name, r.reported_name) as reported_name,
         coalesce(reported.status, 'account deleted') as reported_status,
         (select count(*) from public.reports x where not x.is_repeat
             and (x.reported_id = r.reported_id or x.reported_keys && r.reported_keys)) as reports_against_them,
         r.reporter_id, reporter.name as reporter_name
    from public.reports r
    left join public.users reported on reported.id = r.reported_id
    left join public.users reporter on reporter.id = r.reporter_id
   where r.status = 'open'
   order by r.created_at desc;

create or replace function public.ban_user(target uuid) returns text
language plpgsql security definer set search_path = public as $$
declare who text; keys text[] := person_keys(target);
begin
  update users set status = 'banned' where id = target returning name into who;
  if who is null then
    -- They deleted their account: ban the emails we know from reports.
    select max(r.reported_name), coalesce(array_agg(distinct k), '{}') into who, keys
      from reports r, unnest(r.reported_keys) k where r.reported_id = target;
    if who is null then return 'No one with that id'; end if;
  end if;
  insert into banned_emails (email_key, banned_id) select k, target from unnest(keys) k on conflict do nothing;
  -- Already back under a new account with one of those emails? Ban that one too.
  update users u set status = 'banned' where u.status <> 'banned' and person_keys(u.id) && keys;
  update connections c set status = 'declined'
   where c.status <> 'declined' and exists (select 1 from users u where u.status = 'banned' and u.id in (c.from_user, c.to_user));
  update reports set status = 'actioned' where status = 'open' and (reported_id = target or reported_keys && keys);
  return who || ' is banned';
end $$;

create or replace function public.unban_user(target uuid) returns text
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  delete from banned_emails where banned_id = target or email_key = any (person_keys(target));
  update users set status = 'active' where id = target and status = 'banned' returning name into who;
  return coalesce(who || ' can use Roomshare again', 'Their email can be used again');
end $$;

-- ---------------------------------------------------------------- 5. blocks that survive a new account

create table public.block_keys (
  blocker_id uuid not null references public.users on delete cascade,
  blocked_key text not null,
  blocked_id uuid not null,          -- not a link: the account may be deleted
  primary key (blocker_id, blocked_key)
);
alter table public.block_keys enable row level security;
create index block_keys_by_key on public.block_keys (blocked_key);

insert into public.block_keys (blocker_id, blocked_key, blocked_id)
  select b.blocker_id, k, b.blocked_id from public.blocks b, unnest(public.person_keys(b.blocked_id)) k
  on conflict do nothing;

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
  insert into block_keys (blocker_id, blocked_key, blocked_id)
    select me, k, target from unnest(person_keys(target)) k
    on conflict (blocker_id, blocked_key) do update set blocked_id = excluded.blocked_id;
  update connections set status = 'declined'
   where (from_user = me and to_user = target) or (from_user = target and to_user = me);
end $$;

create or replace function public.unblock_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); was text;
begin
  delete from block_keys where blocker_id = me and blocked_id = target;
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

-- Puts back the blocks other people had on someone who is new here but whose email is not.
create or replace function public.restore_blocks(who uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from users where id = who) then return; end if;
  insert into blocks (blocker_id, blocked_id)
    select distinct k.blocker_id, who from block_keys k
     where k.blocked_key = any (person_keys(who)) and k.blocker_id <> who
    on conflict do nothing;
  update block_keys set blocked_id = who where blocked_key = any (person_keys(who)) and blocker_id <> who;
  update connections c set status = 'declined'
   where c.status <> 'declined' and who in (c.from_user, c.to_user) and is_blocked(c.from_user, c.to_user);
end $$;

-- ---------------------------------------------------------------- joining, and 2. gender

create or replace function public.on_user_join() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from banned_emails where email_key = any (person_keys(new.id))) then
    raise exception 'This email cannot be used on Roomshare, because an account using it was banned.';
  end if;
  return new;
end $$;
create trigger users_join before insert on public.users
  for each row execute function public.on_user_join();

create or replace function public.on_user_joined() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform restore_blocks(new.id); return null; end $$;
create trigger users_joined after insert on public.users
  for each row execute function public.on_user_joined();

-- Women-only mode depends on this answer, so people cannot switch it themselves.
-- To correct a real mistake, in the SQL Editor:
--   update users set gender = 0 where id = '<their id>';   -- 0 woman, 1 man, 2 non-binary
create or replace function public.keep_gender() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.gender is distinct from old.gender and current_user in ('authenticated', 'anon') then
    raise exception 'Gender cannot be changed after sign-up. Email us if it is wrong.';
  end if;
  return new;
end $$;
create trigger users_keep_gender before update on public.users
  for each row execute function public.keep_gender();

-- ---------------------------------------------------------------- 3. verified badge

-- Companies whose email addresses earn the badge. Anyone else who confirms a work
-- email waits in companies_to_approve until you add their company.
insert into public.company_domains (domain, company_name) values
  ('accenture.com', 'Accenture'), ('adobe.com', 'Adobe'), ('amazon.com', 'Amazon'), ('atlassian.com', 'Atlassian'),
  ('axisbank.com', 'Axis Bank'), ('bigbasket.com', 'BigBasket'), ('bosch.com', 'Bosch'), ('browserstack.com', 'BrowserStack'),
  ('capgemini.com', 'Capgemini'), ('cisco.com', 'Cisco'), ('cognizant.com', 'Cognizant'), ('cred.club', 'CRED'),
  ('deloitte.com', 'Deloitte'), ('dell.com', 'Dell'), ('ey.com', 'EY'), ('flipkart.com', 'Flipkart'),
  ('freshworks.com', 'Freshworks'), ('gs.com', 'Goldman Sachs'), ('google.com', 'Google'), ('groww.in', 'Groww'),
  ('hcltech.com', 'HCLTech'), ('hdfcbank.com', 'HDFC Bank'), ('honeywell.com', 'Honeywell'), ('hp.com', 'HP'),
  ('ibm.com', 'IBM'), ('icicibank.com', 'ICICI Bank'), ('infosys.com', 'Infosys'), ('intel.com', 'Intel'),
  ('intuit.com', 'Intuit'), ('jpmorgan.com', 'JPMorgan'), ('jpmchase.com', 'JPMorgan Chase'), ('kpmg.com', 'KPMG'),
  ('linkedin.com', 'LinkedIn'), ('ltimindtree.com', 'LTIMindtree'), ('meesho.com', 'Meesho'), ('microsoft.com', 'Microsoft'),
  ('morganstanley.com', 'Morgan Stanley'), ('mphasis.com', 'Mphasis'), ('myntra.com', 'Myntra'), ('nvidia.com', 'NVIDIA'),
  ('olacabs.com', 'Ola'), ('oracle.com', 'Oracle'), ('paytm.com', 'Paytm'), ('persistent.com', 'Persistent Systems'),
  ('phonepe.com', 'PhonePe'), ('pwc.com', 'PwC'), ('qualcomm.com', 'Qualcomm'), ('razorpay.com', 'Razorpay'),
  ('salesforce.com', 'Salesforce'), ('samsung.com', 'Samsung'), ('sap.com', 'SAP'), ('siemens.com', 'Siemens'),
  ('swiggy.in', 'Swiggy'), ('target.com', 'Target'), ('tcs.com', 'TCS'), ('techmahindra.com', 'Tech Mahindra'),
  ('thoughtworks.com', 'Thoughtworks'), ('uber.com', 'Uber'), ('walmart.com', 'Walmart'), ('wellsfargo.com', 'Wells Fargo'),
  ('wipro.com', 'Wipro'), ('zerodha.com', 'Zerodha'), ('zohocorp.com', 'Zoho'), ('zomato.com', 'Zomato')
on conflict (domain) do nothing;

-- The approved company for an email domain, or null. in.ibm.com counts as ibm.com.
create or replace function public.approved_company(d text) returns text
language sql stable security definer set search_path = public as $$
  select company_name from company_domains c
   where lower(c.domain) = lower(d) or right(lower(d), length(c.domain) + 1) = '.' || lower(c.domain)
   order by length(c.domain) desc limit 1;
$$;

-- Badges given before this list existed: keep the approved ones, and only the first
-- account for each work email. The others go on the waiting list; nothing is deleted.
update public.work_verifications set company_name = coalesce(public.approved_company(domain), company_name),
  verified_at = case when public.approved_company(domain) is null then null else verified_at end;
update public.work_verifications w set verified_at = null
 where verified_at is not null and exists (
   select 1 from public.work_verifications x
    where x.verified_at is not null and public.email_key(x.work_email) = public.email_key(w.work_email)
      and (x.verified_at, x.user_id) < (w.verified_at, w.user_id));
create unique index one_badge_per_work_email on public.work_verifications (public.email_key(work_email))
  where verified_at is not null;

-- Called by the "work-email" function once someone has proved the address is theirs.
-- result: 'verified', 'waiting' (company not on the list yet), 'taken' or 'banned'.
create or replace function public.confirm_work_email(who uuid, email text, email_domain text, guess text)
returns table (result text, company text)
language plpgsql security definer set search_path = public as $$
declare known text := approved_company(email_domain);
begin
  if exists (select 1 from banned_emails b where b.email_key = email_key(email)) then
    return query select 'banned', null::text; return;
  end if;
  -- A company we do not know yet never replaces a badge you already have.
  if known is null and exists (select 1 from work_verifications w where w.user_id = who and w.verified_at is not null) then
    return query select 'waiting', guess; return;
  end if;
  begin
    insert into work_verifications as w (user_id, work_email, company_name, domain, confirmed_at, verified_at)
      values (who, email, coalesce(known, guess), email_domain, now(), case when known is null then null else now() end)
      on conflict (user_id) do update set work_email = excluded.work_email, company_name = excluded.company_name,
        domain = excluded.domain, confirmed_at = excluded.confirmed_at, verified_at = excluded.verified_at;
  exception when unique_violation then
    return query select 'taken', null::text; return;
  end;
  perform restore_blocks(who);
  return query select case when known is null then 'waiting' else 'verified' end, coalesce(known, guess);
end $$;

create view public.companies_to_approve with (security_invoker = true) as
  select domain, count(*) as people_waiting, min(confirmed_at) as waiting_since
    from public.work_verifications
   where confirmed_at is not null and verified_at is null and public.approved_company(domain) is null
   group by domain order by people_waiting desc, waiting_since;
revoke all on public.companies_to_approve from anon, authenticated;

create or replace function public.approve_company(new_domain text, name text) returns text
language plpgsql security definer set search_path = public as $$
declare d text := lower(trim(new_domain)); n integer;
begin
  if d !~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' then return 'Write the part after the @, for example acme.in'; end if;
  insert into company_domains (domain, company_name) values (d, trim(name))
    on conflict (domain) do update set company_name = excluded.company_name;
  update work_verifications w set verified_at = now(), company_name = trim(name)
   where w.user_id in (
     select distinct on (email_key(x.work_email)) x.user_id from work_verifications x
      where x.confirmed_at is not null and x.verified_at is null
        and (x.domain = d or right(x.domain, length(d) + 1) = '.' || d)
        and not exists (select 1 from work_verifications y where y.verified_at is not null and email_key(y.work_email) = email_key(x.work_email))
      order by email_key(x.work_email), x.confirmed_at);
  get diagnostics n = row_count;
  return trim(name) || ' added. New badges given: ' || n;
end $$;

-- ---------------------------------------------------------------- 6. daily limits

-- Counted per email, so a new account with the same email does not start again.
-- Rows are removed after a day or two.
create table public.daily_counts (
  who text not null,
  what text not null,
  day date not null,
  n integer not null,
  primary key (who, what, day)
);
alter table public.daily_counts enable row level security;

-- Uses up one of today's allowance. False when there is none left.
create or replace function public.take_allowance(who text, what text, most integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  delete from daily_counts c where c.day < today - 1;
  insert into daily_counts as c (who, what, day, n) values (take_allowance.who, take_allowance.what, today, 1)
    on conflict on constraint daily_counts_pkey do update set n = c.n + 1 where c.n < most;
  return found;
end $$;

create or replace function public.limit_key(who uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select email_key(email) from auth.users where id = who), who::text);
$$;

-- Saves a new work email code. Returns 0 when it may be sent, the seconds left to wait,
-- or -1 when the day's codes are used up (5 per person, and 5 per address).
create or replace function public.start_work_code(who uuid, address text, hash text) returns integer
language plpgsql security definer set search_path = public as $$
declare left_over integer;
begin
  perform pg_advisory_xact_lock(hashtext('work-code:' || who)); -- one at a time per person
  select ceil(extract(epoch from expires_at - now())) - 600 + 15 into left_over from email_codes where user_id = who;
  if left_over > 0 then return left_over; end if;
  if not take_allowance(limit_key(who), 'work-code', 5) then return -1; end if;
  if not take_allowance(email_key(address), 'work-code-to', 5) then return -1; end if;
  insert into email_codes (user_id, email, code_hash, attempts, expires_at)
    values (who, address, hash, 0, now() + interval '10 minutes')
    on conflict (user_id) do update set email = excluded.email, code_hash = excluded.code_hash,
      attempts = 0, expires_at = excluded.expires_at;
  return 0;
end $$;

-- ---------------------------------------------------------------- 4. the same privacy rules everywhere

-- Do both people's gender settings allow the other? The same rules as "Gender
-- preference" and "Women-only mode" in hardFilter (engine.js). Change both together.
create or replace function public.gender_settings_fit(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with p as (
    select u.id, u.gender, pr.gender_pref, pr.women_only,
           u.gender = 0 and exists (select 1 from work_verifications w where w.user_id = u.id and w.verified_at is not null) as verified_woman
      from users u join preferences pr on pr.user_id = u.id where u.id in (a, b)
  )
  select coalesce((
    select (x.gender = y.gender or (x.gender_pref = 1 and y.gender_pref = 1))
       and (not x.women_only or y.verified_woman) and (not y.women_only or x.verified_woman)
      from p x, p y where x.id = a and y.id = b), false);
$$;

create or replace function public.can_reach(viewer uuid, target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from users where id = target and status = 'active')
     and not is_blocked(viewer, target) and gender_settings_fit(viewer, target);
$$;

-- Which of these people may the viewer open? People they chat with, people who sent
-- them a request, and people whose settings allow it. Used by the "matches" function.
create or replace function public.visible_people(viewer uuid, ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select u.id from users u
   where u.id = any (ids) and u.id <> viewer and u.status <> 'banned' and not is_blocked(viewer, u.id)
     and (can_reach(viewer, u.id) or exists (
       select 1 from connections c
        where (c.status = 'accepted' and viewer in (c.from_user, c.to_user) and u.id in (c.from_user, c.to_user))
           or (c.status = 'interested' and c.from_user = u.id and c.to_user = viewer)));
$$;

create or replace function public.send_interest(target uuid) returns public.connections
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c connections;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if target = me then raise exception 'You cannot send a request to yourself'; end if;
  if not exists (select 1 from users where id = me and status <> 'banned') then
    raise exception 'Your account cannot send requests';
  end if;
  if not can_reach(me, target) then raise exception 'This person is not available'; end if;

  select * into c from connections where from_user = target and to_user = me;
  if found then
    if c.status = 'interested' then
      update connections set status = 'accepted', accepted_at = now() where id = c.id returning * into c;
      insert into messages (connection_id, body, is_system) values (c.id, 'You both said Interested. Chat is open.', true);
    end if;
    return c;
  end if;

  select * into c from connections where from_user = me and to_user = target;
  if found then return c; end if;
  if not take_allowance(limit_key(me), 'request', 30) then
    raise exception 'You have sent 30 requests today. Please send more tomorrow.';
  end if;
  insert into connections (from_user, to_user) values (me, target)
    on conflict (from_user, to_user) do update set from_user = excluded.from_user
    returning * into c;
  return c;
end $$;

create or replace function public.respond_interest(conn_id bigint, accept boolean) returns public.connections
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c connections;
begin
  select * into c from connections
   where id = conn_id and to_user = me and status = 'interested' and not is_blocked(from_user, to_user) for update;
  if not found or not exists (select 1 from users where id = me and status <> 'banned') then
    raise exception 'Request not found';
  end if;
  if accept and not gender_settings_fit(me, c.from_user) then
    raise exception 'You cannot accept this request, because your roommate gender or women-only settings no longer fit.';
  end if;
  update connections
     set status = case when accept then 'accepted' else 'declined' end,
         accepted_at = case when accept then now() else null end
   where id = c.id returning * into c;
  if accept then
    insert into messages (connection_id, body, is_system) values (c.id, 'You both said Interested. Chat is open.', true);
  end if;
  return c;
end $$;

-- ---------------------------------------------------------------- 7. size limits and real answers

create or replace function public.short_list(items text[], most integer, longest integer) returns boolean
language sql immutable set search_path = public as $$
  select cardinality(items) <= most and array_position(items, null) is null
     and not exists (select 1 from unnest(items) x where char_length(x) > longest);
$$;

-- Same questions and number of options as QUESTIONS in engine.js. Adding a question
-- there needs a new migration that replaces this function.
create or replace function public.real_answer(question text, answer smallint) returns boolean
language sql immutable set search_path = public as $$
  select answer >= 0 and case
    when question in ('work', 'diet') then answer <= 3
    when question in ('bedtime', 'clean', 'chores', 'nonveg', 'cooking', 'smoking', 'drinking', 'guests', 'vibe', 'pets') then answer <= 2
    else false end;
$$;

-- Tidy anything already over the limits (the app never saves such values), then enforce them.
update public.users set hometown = left(hometown, 60), city = left(city, 60)
 where char_length(hometown) > 60 or char_length(city) > 60;
update public.users set languages = '{English}' where not public.short_list(languages, 30, 40);
update public.users set interests = '{}' where not public.short_list(interests, 30, 40);
update public.users set photo_path = null where char_length(photo_path) > 120;
update public.users set phone = null where char_length(phone) > 20;
update public.preferences set areas = array[left(areas[1], 60)] where not public.short_list(areas, 3, 60) and areas[1] is not null;
delete from public.answers where not public.real_answer(question_key, answer_value);
update public.preferences set move_in_date = current_date where move_in_date not between '2020-01-01' and '2100-01-01';

alter table public.users
  add constraint users_short_fields check (char_length(hometown) <= 60 and char_length(city) <= 60
    and char_length(photo_path) <= 120 and char_length(phone) <= 20),
  add constraint users_short_lists check (public.short_list(languages, 30, 40) and public.short_list(interests, 30, 40));
alter table public.preferences
  add constraint preferences_short_areas check (public.short_list(areas, 3, 60)),
  add constraint preferences_real_date check (move_in_date between '2020-01-01' and '2100-01-01');
alter table public.answers
  add constraint answers_real check (public.real_answer(question_key, answer_value));

-- ---------------------------------------------------------------- who may call what

-- Server only. short_list and real_answer stay open: the limits above need them.
revoke all on function public.email_key(text), public.person_keys(uuid), public.on_report_insert(),
  public.ban_user(uuid), public.unban_user(uuid), public.restore_blocks(uuid), public.on_user_join(),
  public.on_user_joined(), public.keep_gender(), public.approved_company(text),
  public.confirm_work_email(uuid, text, text, text), public.approve_company(text, text),
  public.take_allowance(text, text, integer), public.limit_key(uuid), public.start_work_code(uuid, text, text),
  public.gender_settings_fit(uuid, uuid), public.can_reach(uuid, uuid), public.visible_people(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.email_key(text), public.confirm_work_email(uuid, text, text, text),
  public.start_work_code(uuid, text, text), public.visible_people(uuid, uuid[]) to service_role;
