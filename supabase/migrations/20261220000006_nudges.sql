-- Daily nudges by email (sent by the notify function, which checks everything again):
--   - a reminder when a request has had no answer for 2 days (once per request)
--   - "Did you move in together?" 14 days after two people connect (once each).
--     That answer is the blueprint's main success number.
-- Runs every day at 10:00 am India time (04:30 UTC) with pg_cron.

create extension if not exists pg_cron;

create or replace function public.daily_nudges() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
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
     where c.status = 'accepted' and c.moved_in is null
       and c.accepted_at < now() - interval '14 days' and c.accepted_at > now() - interval '21 days'
       and not exists (select 1 from notification_log
                        where key = 'movein:' || c.id || ':' || (case when s.side = 0 then c.from_user else c.to_user end))
  loop
    perform poke_notify('movein', r.id); n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.daily_nudges() from public, anon, authenticated;

select cron.schedule('daily-nudges', '30 4 * * *', 'select public.daily_nudges()');
