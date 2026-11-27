-- ============================================================================
--  HomeCare — Supabase database setup, part 12 (phone-testing feedback)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_11 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. Every column must be "true":
--
--       zones_ok | dispatch_ok | profile_ok | documents_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT CHANGES
--  - Service area: all of Islamabad and Rawalpindi (the small pilot zones are switched off).
--  - Rider search starts within 3 km, widens to 6 km after 3 minutes; an order nobody accepts in
--    10 minutes is cancelled automatically (admin → Settings can change these numbers).
--  - Profile photo and city; phone re-verification for email / Google accounts every 15 days.
--  - CNIC is no longer asked from customers (riders and ustaads still give it).
--  - Rider registration: driving licence, vehicle registration and vehicle photo for motor vehicles.
--
--  For developers: this mirrors supabase/migrations/20261125000000_round3.sql and is covered by
--  `npm run db:test`. Change both together.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- Service area: two city-wide zones; the small pilot zones are switched off.
-- ---------------------------------------------------------------------------
insert into public.service_zones (slug, name, city, area)
values
  ('isb-all', 'Islamabad', 'islamabad',
   extensions.st_multi(extensions.st_makeenvelope(72.80, 33.54, 73.30, 33.80, 4326))::extensions.geography),
  ('rwp-all', 'Rawalpindi', 'rawalpindi',
   extensions.st_multi(extensions.st_makeenvelope(72.90, 33.42, 73.25, 33.66, 4326))::extensions.geography)
on conflict (slug) do update set name = excluded.name, city = excluded.city, area = excluded.area, is_active = true;

update public.service_zones set is_active = false where slug not in ('isb-all', 'rwp-all');

-- ---------------------------------------------------------------------------
-- Dispatch: 3 km first, 6 km after 3 minutes, give up (cancel) after 10 minutes.
-- (Keeps the women-first preference from the safety update.)
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value, description) values
  ('dispatch_start_km', '3', 'Riders are searched within this distance first (km).'),
  ('dispatch_expand_after_minutes', '3', 'After this many minutes without a rider, the search widens to dispatch_radius_km.'),
  ('order_expiry_minutes', '10', 'A Sauda Run order nobody accepts within this many minutes is cancelled automatically.')
on conflict (key) do nothing;

-- The widest search (and the "riders near you" map) is 6 km; more offers fit in 10 minutes.
update public.app_settings set value = '6',
       description = 'Widest rider search (km), reached after dispatch_expand_after_minutes; also the "riders near you" map.'
 where key = 'dispatch_radius_km' and value::text = '5';
update public.app_settings set value = '12' where key = 'max_auto_offers' and value::text = '3';

-- How far the search for a rider currently reaches for an order (km).
create or replace function public.order_search_km(p_created_at timestamptz)
returns double precision
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when now() - p_created_at < make_interval(mins => coalesce((public.setting('dispatch_expand_after_minutes'))::text::integer, 3))
      then coalesce((public.setting('dispatch_start_km'))::text::double precision, 3)
    else coalesce((public.setting('dispatch_radius_km'))::text::double precision, 6)
  end;
$$;

revoke execute on function public.order_search_km(timestamptz) from public, anon;
grant execute on function public.order_search_km(timestamptz) to authenticated;

create or replace function public.offer_order_to_next_rider(p_order uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  pick_id uuid;
  pick_km double precision;
  new_offer uuid;
  women_first boolean;
  radius double precision;
  max_offers integer := coalesce((public.setting('max_auto_offers'))::text::integer, 12);
  secs integer := coalesce((public.setting('offer_seconds'))::text::integer, 30);
begin
  select * into o from public.orders where id = p_order for update;
  if not found or o.status <> 'requested' or o.dispatch_gave_up_at is not null then
    return null;
  end if;
  if exists (select 1 from public.order_offers where order_id = o.id and status = 'offered') then
    return null;
  end if;
  if (select count(*) from public.order_offers where order_id = o.id) >= max_offers then
    update public.orders set dispatch_gave_up_at = now() where id = o.id;
    return null;
  end if;
  radius := public.order_search_km(o.created_at);
  select coalesce(pr.prefer_female_partner, false) into women_first from public.profiles pr where pr.id = o.customer_id;

  select p.id, extensions.st_distance(p.last_location, o.delivery_location) / 1000
    into pick_id, pick_km
    from public.partners p
   where p.role = 'rider' and p.status = 'approved' and p.is_online
     and p.last_location is not null
     and p.last_seen_at > now() - interval '2 minutes'
     and extensions.st_dwithin(p.last_location, o.delivery_location, radius * 1000)
     and not exists (select 1 from public.orders x
                      where x.rider_id = p.id and x.status in ('accepted', 'at_shop', 'on_the_way'))
     and not exists (select 1 from public.order_offers f
                      where f.rider_id = p.id and (f.order_id = o.id or f.status = 'offered'))
   order by case when coalesce(women_first, false) and p.gender = 'female' then 0 else 1 end,
            extensions.st_distance(p.last_location, o.delivery_location)
   limit 1;
  if pick_id is null then
    return null;
  end if;

  begin
    insert into public.order_offers (order_id, rider_id, distance_km, expires_at)
    values (o.id, pick_id, round(pick_km::numeric, 2), now() + make_interval(secs => secs))
    returning id into new_offer;
  exception when unique_violation then
    return null;
  end;
  perform public.enqueue_notification(pick_id, 'partner', 'new_offer', o.id,
    jsonb_build_object('code', o.code, 'fee', o.estimated_fee, 'km', round(pick_km::numeric, 1)));
  return new_offer;
end;
$$;

revoke execute on function public.offer_order_to_next_rider(uuid) from public, anon, authenticated;

create or replace function public.dispatch_pending()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n integer := 0;
  expiry integer := coalesce((public.setting('order_expiry_minutes'))::text::integer, 10);
begin
  update public.order_offers set status = 'expired', answered_at = now()
   where status = 'offered' and expires_at <= now();

  -- Nobody accepted in time: cancel (the customer is notified; no fee).
  update public.orders
     set status = 'cancelled', cancelled_at = now(), cancelled_by = null,
         cancel_reason = 'No rider accepted in time'
   where status = 'requested' and created_at < now() - make_interval(mins => expiry);

  for r in
    select o.id from public.orders o
     where o.status = 'requested' and o.dispatch_gave_up_at is null
       and not exists (select 1 from public.order_offers f where f.order_id = o.id and f.status = 'offered')
     order by o.created_at
     limit 50
  loop
    if public.offer_order_to_next_rider(r.id) is not null then
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

revoke execute on function public.dispatch_pending() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profile: photo, city, last phone verification.
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists avatar_path text
  check (avatar_path is null or char_length(avatar_path) <= 200);
alter table public.profiles add column if not exists city text
  check (city is null or city in ('islamabad', 'rawalpindi'));
alter table public.profiles add column if not exists phone_verified_at timestamptz;
grant update (avatar_path, city) on public.profiles to authenticated;

update public.profiles set phone_verified_at = coalesce(phone_verified_at, now()) where phone is not null;

-- A phone number only reaches auth.users after an SMS code, so a new or changed number is verified.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone, email, phone_verified_at)
  values (new.id, public.to_e164(new.phone), nullif(lower(btrim(new.email)), ''),
          case when new.phone is not null and new.phone <> '' then now() end)
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.handle_user_phone_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set phone = public.to_e164(new.phone),
         phone_verified_at = case when new.phone is not null and new.phone <> '' then now() end
   where id = new.id;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_phone_change() from public, anon, authenticated;

-- The app calls this right after the person enters an SMS code for their own number again
-- (email / Google accounts, every 15 days). The session must come from a code entered in the last
-- 10 minutes.
create or replace function public.mark_phone_verified()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  fresh boolean;
  stamp timestamptz;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
     where a ->> 'method' in ('otp', 'sms')
       and (a ->> 'timestamp')::bigint > extract(epoch from now())::bigint - 600
  ) into fresh;
  if not fresh then
    raise exception 'code_required' using errcode = 'P0001';
  end if;
  update public.profiles set phone_verified_at = now()
   where id = me and phone is not null
  returning phone_verified_at into stamp;
  if stamp is null then
    raise exception 'no_phone' using errcode = 'P0001';
  end if;
  return stamp;
end;
$$;

revoke execute on function public.mark_phone_verified() from public, anon;
grant execute on function public.mark_phone_verified() to authenticated;

-- Profile photos: a public bucket, one folder per person (avatars/<user id>/<file>).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "avatars: upload own" on storage.objects;
create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: replace own" on storage.objects;
create policy "avatars: replace own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: delete own" on storage.objects;
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: read" on storage.objects;
create policy "avatars: read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars');

-- ---------------------------------------------------------------------------
-- Customers: date of birth only; CNIC is for riders and ustaads (their application).
-- ---------------------------------------------------------------------------
alter table public.identities alter column cnic drop not null;

create or replace function public.save_identity(p_date_of_birth date, p_cnic text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  digits text := nullif(regexp_replace(coalesce(p_cnic, ''), '[^0-9]', '', 'g'), '');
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
  if digits is not null and digits !~ '^[0-9]{13}$' then
    raise exception 'cnic_invalid' using errcode = 'P0001';
  end if;
  if digits is not null and exists (select 1 from public.identities where cnic = digits) then
    raise exception 'cnic_taken' using errcode = 'P0001';
  end if;
  insert into public.identities (user_id, date_of_birth, cnic) values (me, p_date_of_birth, digits);
  update public.profiles set identity_done = true where id = me;
end;
$$;

revoke execute on function public.save_identity(date, text) from public, anon;
grant execute on function public.save_identity(date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Rider documents like inDrive: licence, vehicle registration and vehicle photo (motor vehicles).
-- ---------------------------------------------------------------------------
drop policy if exists "partner docs: upload own" on storage.objects;
create policy "partner docs: upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'partner-documents'
    and name ~ ('^' || (select auth.uid())::text || '/(cnic_front|cnic_back|selfie|license|vehicle_reg|vehicle_photo)\.(jpg|jpeg|png|webp)$')
    and (select public.partner_can_edit())
  );

drop policy if exists "partner docs: replace own" on storage.objects;
create policy "partner docs: replace own" on storage.objects for update to authenticated
  using (
    bucket_id = 'partner-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.partner_can_edit())
  )
  with check (
    bucket_id = 'partner-documents'
    and name ~ ('^' || (select auth.uid())::text || '/(cnic_front|cnic_back|selfie|license|vehicle_reg|vehicle_photo)\.(jpg|jpeg|png|webp)$')
  );

create or replace function public.submit_partner_application()
returns public.partners
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.partners;
  missing text[] := '{}';
  doc text;
  docs text[] := array['cnic_front', 'cnic_back', 'selfie'];
begin
  select * into p from public.partners where id = auth.uid() for update;
  if not found then
    raise exception 'partner_not_found' using errcode = 'P0001';
  end if;
  if p.status not in ('draft', 'rejected') then
    raise exception 'partner_not_editable' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.profiles where id = p.id and full_name is not null) then
    missing := array_append(missing, 'full_name');
  end if;
  if p.cnic_number is null then missing := array_append(missing, 'cnic_number'); end if;
  if p.payout_method is null or p.payout_account is null then missing := array_append(missing, 'payout'); end if;
  if p.role = 'rider' and (p.vehicle_type is null or (p.vehicle_type <> 'bicycle' and p.vehicle_number is null)) then
    missing := array_append(missing, 'vehicle');
  end if;
  if p.role = 'ustaad' and cardinality(p.trades) = 0 then missing := array_append(missing, 'trades'); end if;
  -- Motor vehicles also need the licence, registration and a photo showing the plate.
  if p.role = 'rider' and p.vehicle_type is not null and p.vehicle_type <> 'bicycle' then
    docs := docs || array['license', 'vehicle_reg', 'vehicle_photo'];
  end if;
  foreach doc in array docs loop
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'partner-documents' and o.name like p.id::text || '/' || doc || '.%'
    ) then
      missing := array_append(missing, doc);
    end if;
  end loop;

  if cardinality(missing) > 0 then
    raise exception 'application_incomplete' using errcode = 'P0001', detail = array_to_string(missing, ',');
  end if;

  update public.partners
     set status = 'pending', submitted_at = now(), status_reason = null
   where id = p.id
  returning * into p;
  return p;
end;
$$;

revoke execute on function public.submit_partner_application() from public, anon;
grant execute on function public.submit_partner_application() to authenticated;

-- ---------------------------------------------------------------------------
-- Rider card: also the rider's photo.
-- ---------------------------------------------------------------------------
drop function if exists public.assigned_partner(text, uuid);
create function public.assigned_partner(p_kind text, p_id uuid)
returns table (name text, phone text, avatar_path text, vehicle_type text, vehicle_number text,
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
    select pr.full_name, pr.phone, pr.avatar_path, pa.vehicle_type::text, pa.vehicle_number,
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
  (select count(*) from public.service_zones where slug in ('isb-all', 'rwp-all') and is_active) = 2 as zones_ok,
  to_regprocedure('public.order_search_km(timestamptz)') is not null
    and exists (select 1 from public.app_settings where key = 'order_expiry_minutes') as dispatch_ok,
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'phone_verified_at')
    and exists (select 1 from storage.buckets where id = 'avatars')
    and to_regprocedure('public.mark_phone_verified()') is not null as profile_ok,
  exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
          and policyname = 'partner docs: upload own' and with_check like '%vehicle_reg%') as documents_ok;
