-- ============================================================================
--  HomeCare — two complete TEST accounts (customer + approved rider in one)
-- ============================================================================
--
--  For testing only. Each account can order as a customer AND switch to Rider mode already
--  approved (CNIC, motorbike, licence details, wallet), so you can test both sides on two phones.
--
--    Account A: 0300 0000101  code 101101   "Test Ali"    (Islamabad)
--    Account B: 0300 0000202  code 202202   "Test Bilal"  (Rawalpindi)
--
--  BEFORE RUNNING
--  1. SETUP_01 … SETUP_12 are done.
--  2. Both numbers are in Authentication → Sign In / Providers → Phone → Test Phone Numbers:
--       923000000101=101101,923000000202=202202
--  3. On a phone, sign in ONCE with each number (enter the code). When the app asks for your
--     name, just close the app — this creates the account.
--
--  THEN: SQL Editor → paste ALL of this → Run. The result shows both accounts with
--  ready = true. Open the app again: it goes straight to the home screen.
--
--  Safe to run again. It only touches these two test numbers.
-- ============================================================================

do $$
declare
  accounts constant jsonb := '[
    {"phone": "+923000000101", "name": "Test Ali", "dob": "1995-01-01", "assistant": "Jack",
     "city": "islamabad", "cnic": "35202-0000101-1", "vehicle": "motorcycle", "plate": "ICT-1011",
     "wallet": "03000000101", "lat": 33.6844, "lng": 73.0479, "house": "House 1, Street 10",
     "area": "G-9/4", "address": "House 1, Street 10, G-9/4, Islamabad"},
    {"phone": "+923000000202", "name": "Test Bilal", "dob": "1994-02-02", "assistant": "Sara",
     "city": "rawalpindi", "cnic": "37405-0000202-3", "vehicle": "motorcycle", "plate": "RIR-2022",
     "wallet": "03000000202", "lat": 33.6290, "lng": 73.0710, "house": "House 2, Street 5",
     "area": "Satellite Town", "address": "House 2, Street 5, Satellite Town, Rawalpindi"}
  ]';
  a jsonb;
  uid uuid;
begin
  for a in select * from jsonb_array_elements(accounts) loop
    select id into uid from public.profiles where phone = a ->> 'phone';
    if uid is null then
      raise notice 'No account for % yet: sign in once with it in the app, then run this again.', a ->> 'phone';
      continue;
    end if;

    -- Customer: name, date of birth, assistant, city, phone confirmed.
    update public.profiles
       set full_name = a ->> 'name',
           assistant_name = a ->> 'assistant',
           city = a ->> 'city',
           language = 'en',
           identity_done = true,
           phone_verified_at = now()
     where id = uid;

    insert into public.identities (user_id, date_of_birth)
    values (uid, (a ->> 'dob')::date)
    on conflict (user_id) do nothing;

    -- A saved home address (inside the service area).
    if not exists (select 1 from public.addresses where user_id = uid) then
      insert into public.addresses (user_id, label, latitude, longitude, formatted_address, house, area)
      values (uid, 'home', (a ->> 'lat')::double precision, (a ->> 'lng')::double precision,
              a ->> 'address', a ->> 'house', a ->> 'area');
    end if;

    -- Rider: complete application, already approved.
    insert into public.partners (id, role, cnic_number, vehicle_type, vehicle_number,
                                 payout_method, payout_account, status, submitted_at, reviewed_at)
    values (uid, 'rider', a ->> 'cnic', (a ->> 'vehicle')::public.vehicle_type, a ->> 'plate',
            'jazzcash', a ->> 'wallet', 'approved', now(), now())
    on conflict (id) do update
       set role = 'rider',
           cnic_number = excluded.cnic_number,
           vehicle_type = excluded.vehicle_type,
           vehicle_number = excluded.vehicle_number,
           payout_method = excluded.payout_method,
           payout_account = excluded.payout_account,
           status = 'approved',
           status_reason = null,
           submitted_at = coalesce(public.partners.submitted_at, now()),
           reviewed_at = now();
  end loop;
end;
$$;

select p.phone,
       p.full_name,
       p.assistant_name,
       pa.status as rider_status,
       (select count(*) from public.addresses ad where ad.user_id = p.id) as addresses,
       (p.full_name is not null and p.identity_done and p.assistant_name is not null
        and p.phone_verified_at is not null and pa.status = 'approved') as ready
  from public.profiles p
  left join public.partners pa on pa.id = p.id
 where p.phone in ('+923000000101', '+923000000202')
 order by p.phone;
