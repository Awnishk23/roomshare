-- Tools for checking reports, used from Supabase > SQL Editor (not by the app).
--
--   select * from reports_to_review;          -- open reports, newest first
--   select ban_user('<reported_id>');         -- ban someone and close their reports
--   select dismiss_report(<report id>);       -- close a report with no action

create view public.reports_to_review with (security_invoker = true) as
  select r.id, r.created_at, r.reason,
         r.reported_id, reported.name as reported_name, reported.status as reported_status,
         (select count(*) from public.reports x where x.reported_id = r.reported_id) as reports_against_them,
         r.reporter_id, reporter.name as reporter_name
    from public.reports r
    left join public.users reported on reported.id = r.reported_id
    left join public.users reporter on reporter.id = r.reporter_id
   where r.status = 'open'
   order by r.created_at desc;
revoke all on public.reports_to_review from anon, authenticated;

-- Banned people disappear from matches (the matches function only shows active
-- profiles), cannot be sent requests, and cannot un-ban themselves. Their requests
-- and chats are closed, so they cannot message anyone either.
create or replace function public.ban_user(target uuid) returns text
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  update users set status = 'banned' where id = target returning name into who;
  if who is null then return 'No one with that id'; end if;
  update connections set status = 'declined' where target in (from_user, to_user);
  update reports set status = 'actioned' where reported_id = target and status = 'open';
  return who || ' is banned';
end $$;

create or replace function public.dismiss_report(report_id bigint) returns text
language sql security definer set search_path = public as $$
  update reports set status = 'dismissed' where id = report_id and status = 'open'
  returning 'Report ' || id || ' dismissed';
$$;

revoke all on function public.ban_user(uuid), public.dismiss_report(bigint) from public, anon, authenticated;
