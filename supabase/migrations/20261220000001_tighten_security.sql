-- Small security fixes found by the Supabase security check after setup.

-- is_blocked is only used inside the server-side functions. Signed-in people
-- should not be able to ask "has A blocked B?" about other people.
revoke execute on function public.is_blocked(uuid, uuid) from authenticated;

-- Pin the search path of the "updated_at" trigger, like the other functions.
alter function public.touch_updated_at() set search_path = public;
