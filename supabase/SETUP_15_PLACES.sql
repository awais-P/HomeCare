-- ============================================================================
--  HomeCare — Supabase database setup, part 15 (Google address search)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_14 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. Every column must be "true":
--
--       cache_ok | quota_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT ADDS
--  - A shared cache for Google address searches and pin lookups (each place fetched once).
--  - A daily limit per person on Google calls (setting places_daily_limit, 80).
--  Then deploy the `places` function and add the Google key: docs/MAPS.md.
--
--  For developers: this mirrors supabase/migrations/20261128000000_places.sql and is covered by
--  `npm run db:test`. Change both together.
-- ============================================================================


create table if not exists public.place_cache (
  key         text primary key check (char_length(key) between 3 and 300),
  payload     jsonb not null,
  created_at  timestamptz not null default now()
);

create index if not exists place_cache_created_idx on public.place_cache (created_at);
alter table public.place_cache enable row level security;
revoke all on public.place_cache from anon, authenticated;
-- No policies: only the Edge Function (service role) uses it.

create table if not exists public.places_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  day      date not null,
  count    integer not null default 0,
  primary key (user_id, day)
);

alter table public.places_usage enable row level security;
revoke all on public.places_usage from anon, authenticated;

insert into public.app_settings (key, value, description) values
  ('places_daily_limit', '80',
   'Google address searches and pin lookups per person per day (cached answers are free). Above it, OpenStreetMap is used.')
on conflict (key) do nothing;

-- Called by the Edge Function (as the signed-in user) before each Google call. Returns how many
-- are left today; raises 'places_limit' when the day's limit is used up.
create or replace function public.places_take_quota()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Karachi')::date;
  lim integer := coalesce((public.setting('places_daily_limit'))::text::integer, 80);
  used integer;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  insert into public.places_usage (user_id, day, count) values (me, today, 1)
  on conflict (user_id, day) do update set count = public.places_usage.count + 1
  returning count into used;
  if used > lim then
    raise exception 'places_limit' using errcode = 'P0001', detail = lim::text;
  end if;
  return lim - used;
end;
$$;

revoke execute on function public.places_take_quota() from public, anon;
grant execute on function public.places_take_quota() to authenticated;

select
  to_regclass('public.place_cache') is not null
    and not has_table_privilege('authenticated', 'public.place_cache', 'select') as cache_ok,
  to_regprocedure('public.places_take_quota()') is not null
    and not has_function_privilege('anon', 'public.places_take_quota()', 'execute') as quota_ok;
