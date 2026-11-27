-- ============================================================================
--  HomeCare — Supabase database setup, part 11 (sign-up details, riders near you)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_10 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. Every column must be "true":
--
--       identity_ok | rules_ok | nearby_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT ADDS
--  - Sign-up like inDrive: people can start with Google, email or phone; everyone verifies a
--    phone number and gives their name, date of birth and CNIC once (18+, one account per CNIC).
--    Date of birth and CNIC are visible only to the person and admins.
--  - "Riders near you": the customer's map shows online riders/ustaads nearby (no names, positions
--    rounded to about 100 m).
--  - The rider / ustaad card after someone accepts: name, vehicle, rating, completed jobs.
--  For Google and email sign-in, also turn those providers on: docs/SIGN_IN_PROVIDERS.md.
--
--  For developers: this mirrors supabase/migrations/20261124000000_signup_identity.sql and is
--  covered by `npm run db:test`. Change both together.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- New accounts from Google or email keep their email on the profile.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone, email)
  values (new.id, public.to_e164(new.phone), nullif(lower(btrim(new.email)), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Identity: date of birth and CNIC, kept apart from profiles and readable only by the person
-- and admins. One account per CNIC; users must be 18 or older (Terms of Service).
-- ---------------------------------------------------------------------------
create table if not exists public.identities (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  date_of_birth  date not null,
  cnic           text not null unique check (cnic ~ '^[0-9]{13}$'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.identities enable row level security;
revoke all on public.identities from anon, authenticated;
grant select on public.identities to authenticated;

drop policy if exists "identities: read own or admin" on public.identities;
create policy "identities: read own or admin" on public.identities
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

-- True once the person has given their date of birth and CNIC (the app asks until then).
alter table public.profiles add column if not exists identity_done boolean not null default false;

-- Saves date of birth + CNIC (13 digits, dashes allowed). Once saved, only an admin can change
-- them (so a CNIC can't be swapped to dodge a ban or re-used on a second account).
create or replace function public.save_identity(p_date_of_birth date, p_cnic text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  digits text := regexp_replace(coalesce(p_cnic, ''), '[^0-9]', '', 'g');
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.identities where user_id = me) then
    raise exception 'identity_locked' using errcode = 'P0001';
  end if;
  if p_date_of_birth is null or p_date_of_birth < date '1900-01-01'
     or p_date_of_birth > (current_date - interval '18 years')::date then
    raise exception 'too_young' using errcode = 'P0001';
  end if;
  if digits !~ '^[0-9]{13}$' then
    raise exception 'cnic_invalid' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.identities where cnic = digits) then
    raise exception 'cnic_taken' using errcode = 'P0001';
  end if;
  insert into public.identities (user_id, date_of_birth, cnic) values (me, p_date_of_birth, digits);
  update public.profiles set identity_done = true where id = me;
end;
$$;

revoke execute on function public.save_identity(date, text) from public, anon;
grant execute on function public.save_identity(date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Partners online near a spot, for the customer's map. No names or ids, positions rounded to
-- about 100 m, and only partners seen in the last 2 minutes within the dispatch radius.
-- ---------------------------------------------------------------------------
create or replace function public.nearby_partners(lat double precision, lng double precision, p_role text default 'rider')
returns table (latitude double precision, longitude double precision, busy boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select round(extensions.st_y(p.last_location::extensions.geometry)::numeric, 3)::double precision,
         round(extensions.st_x(p.last_location::extensions.geometry)::numeric, 3)::double precision,
         exists (select 1 from public.orders o
                  where o.rider_id = p.id and o.status in ('accepted', 'at_shop', 'on_the_way'))
           or exists (select 1 from public.ustaad_jobs j
                  where j.ustaad_id = p.id and j.status in ('accepted', 'on_the_way', 'arrived', 'quoted', 'in_progress'))
    from public.partners p
   where auth.uid() is not null
     and p.role::text = p_role and p.status = 'approved' and p.is_online
     and p.last_location is not null
     and p.last_seen_at > now() - interval '2 minutes'
     and p.id <> auth.uid()
     and extensions.st_dwithin(
           p.last_location,
           extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
           coalesce((public.setting('dispatch_radius_km'))::text::double precision, 5) * 1000)
   order by extensions.st_distance(
           p.last_location,
           extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography)
   limit 30;
$$;

revoke execute on function public.nearby_partners(double precision, double precision, text) from public, anon;
grant execute on function public.nearby_partners(double precision, double precision, text) to authenticated;

-- ---------------------------------------------------------------------------
-- The rider / ustaad card the customer sees once someone accepts (like inDrive): name, phone,
-- vehicle, rating, completed jobs and since when they work with HomeCare. Only for the customer
-- of that order or booking, and only while it is active.
-- ---------------------------------------------------------------------------
drop function if exists public.assigned_partner(text, uuid);
create function public.assigned_partner(p_kind text, p_id uuid)
returns table (name text, phone text, vehicle_type text, vehicle_number text,
               rating_avg numeric, rating_count integer, completed integer, member_since timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  pid uuid;
begin
  if p_kind = 'order' then
    select rider_id into pid from public.orders
     where id = p_id and customer_id = auth.uid() and status in ('accepted', 'at_shop', 'on_the_way');
  elsif p_kind = 'job' then
    select ustaad_id into pid from public.ustaad_jobs
     where id = p_id and customer_id = auth.uid() and status in ('accepted', 'on_the_way', 'arrived', 'quoted', 'in_progress');
  end if;
  if pid is null then
    return;
  end if;
  return query
    with r as (
      select rating from public.orders where rider_id = pid and rating is not null
      union all
      select rating from public.ustaad_jobs where ustaad_id = pid and rating is not null
    )
    select pr.full_name, pr.phone, pa.vehicle_type::text, pa.vehicle_number,
           (select round(avg(rating)::numeric, 1) from r),
           (select count(*)::integer from r),
           ((select count(*) from public.orders where rider_id = pid and status = 'delivered')
            + (select count(*) from public.ustaad_jobs where ustaad_id = pid and status in ('completed', 'visit_only')))::integer,
           coalesce(pa.reviewed_at, pa.created_at)
      from public.partners pa join public.profiles pr on pr.id = pa.id
     where pa.id = pid;
end;
$$;

revoke execute on function public.assigned_partner(text, uuid) from public, anon;
grant execute on function public.assigned_partner(text, uuid) to authenticated;

select
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'identity_done')
    and to_regclass('public.identities') is not null as identity_ok,
  (select relrowsecurity from pg_class where oid = 'public.identities'::regclass)
    and not has_function_privilege('anon', 'public.save_identity(date, text)', 'execute') as rules_ok,
  to_regprocedure('public.nearby_partners(double precision, double precision, text)') is not null
    and not has_function_privilege('anon', 'public.nearby_partners(double precision, double precision, text)', 'execute')
    and to_regprocedure('public.assigned_partner(text, uuid)') is not null as nearby_ok;
