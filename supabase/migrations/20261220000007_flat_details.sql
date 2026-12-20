-- People who already have a flat ("I have a flat") can describe the room they
-- are offering. Stored with their own preferences row, so the existing
-- "own row only" rule covers it. Others only see it through the matches
-- function (publicView), never by reading this table.
alter table public.preferences
  add column flat_bhk smallint check (flat_bhk between 0 and 3),            -- 1, 2, 3, 4+ BHK
  add column flat_room_rent integer check (flat_room_rent between 1000 and 300000),
  add column flat_deposit integer check (flat_deposit between 0 and 2000000),
  add column flat_furnished smallint check (flat_furnished between 0 and 2), -- un, semi, fully
  add column flat_note text check (char_length(flat_note) <= 200);
