-- ============================================================================
--  HomeCare — Supabase database setup, part 13 (rider fixes from phone testing)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_12 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. Every column must be "true":
--
--       bill_ok | release_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT FIXES
--  - Riders could not upload the shop bill photo, so they could not finish the order.
--  - Riders can hand an order back from the shop too (before buying anything).
--  - An order handed back by a rider is offered again instead of expiring at once.
--
--  For developers: this mirrors supabase/migrations/20261126000000_round4.sql and is covered by
--  `npm run db:test`. Change both together.
-- ============================================================================


drop policy if exists "order media: rider reads own bill" on storage.objects;
create policy "order media: rider reads own bill" on storage.objects for select to authenticated
  using (
    bucket_id = 'order-media'
    and exists (
      select 1 from public.orders o
      where o.rider_id = (select auth.uid())
        and name ~ ('^bills/' || o.id::text || '\.(jpg|jpeg|png|webp)$')
    )
  );

create or replace function public.cancel_order(p_order uuid, p_reason text default null)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  fee integer;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  if o.status in ('delivered', 'cancelled') then
    raise exception 'order_finished' using errcode = 'P0001';
  end if;

  if public.is_admin() then
    if p_reason is null or btrim(p_reason) = '' then
      raise exception 'reason_required' using errcode = 'P0001';
    end if;
    update public.orders set status = 'cancelled', cancelled_at = now(), cancelled_by = 'admin', cancel_reason = btrim(p_reason)
     where id = o.id returning * into o;
  elsif o.customer_id = auth.uid() then
    if o.status in ('at_shop', 'on_the_way') then
      raise exception 'contact_support_to_cancel' using errcode = 'P0001';
    end if;
    fee := case when o.status = 'accepted' then coalesce((public.setting('cancellation') ->> 'fee_after_accept')::integer, 0) else 0 end;
    update public.orders set status = 'cancelled', cancelled_at = now(), cancelled_by = 'customer',
           cancellation_fee = fee, cancel_reason = nullif(btrim(coalesce(p_reason, '')), '')
     where id = o.id returning * into o;
  elsif o.rider_id = auth.uid() then
    -- A rider can hand the order back until they have bought the items (accepted or at the shop).
    if o.status not in ('accepted', 'at_shop') then
      raise exception 'contact_support_to_cancel' using errcode = 'P0001';
    end if;
    -- Logged by the status trigger (-> requested); the next rider is offered it.
    update public.orders
       set status = 'requested', rider_id = null, accepted_at = null,
           at_shop_at = null, shop_distance_km = null, delivery_fee = null
     where id = o.id returning * into o;
  else
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  return o;
end;
$$;

revoke execute on function public.cancel_order(uuid, text) from public, anon;
grant execute on function public.cancel_order(uuid, text) to authenticated;

create or replace function public.orders_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.offer_order_to_next_rider(new.id);
    return new;
  end if;
  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Order taken, cancelled or finished: close open offers.
  if old.status = 'requested' then
    update public.order_offers set status = 'withdrawn', answered_at = now()
     where order_id = new.id and status = 'offered';
  end if;

  -- Rider gave the order back (before buying): don't offer it to them again, and start afresh.
  if old.status in ('accepted', 'at_shop') and new.status = 'requested' then
    if old.rider_id is not null then
      insert into public.order_offers (order_id, rider_id, status, expires_at, answered_at)
      values (new.id, old.rider_id, 'declined', now(), now())
      on conflict (order_id, rider_id) do update set status = 'declined', answered_at = now();
    end if;
    update public.orders set dispatch_gave_up_at = null where id = new.id;
    perform public.offer_order_to_next_rider(new.id);
  end if;

  -- Rider left the shop: questions nobody answered are closed.
  if old.status = 'at_shop' then
    update public.order_substitutions set status = 'no_reply', answered_at = now()
     where order_id = new.id and status = 'pending';
  end if;

  -- Notifications
  if new.status in ('accepted', 'at_shop', 'on_the_way', 'delivered')
     or (new.status = 'cancelled' and new.cancelled_by is distinct from 'customer') then
    perform public.enqueue_notification(new.customer_id, 'customer', 'order_status', new.id,
      jsonb_build_object('code', new.code, 'status', new.status));
  end if;
  if new.status = 'accepted' and new.rider_id is not null and auth.uid() is distinct from new.rider_id then
    perform public.enqueue_notification(new.rider_id, 'partner', 'order_assigned', new.id,
      jsonb_build_object('code', new.code));
  end if;
  if new.status = 'cancelled' and old.rider_id is not null then
    perform public.enqueue_notification(old.rider_id, 'partner', 'order_cancelled', new.id,
      jsonb_build_object('code', new.code));
  end if;
  return new;
end;
$$;

revoke execute on function public.orders_after_change() from public, anon, authenticated;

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
   where status = 'requested'
     -- Counted from when it last started waiting (placed, or handed back by a rider).
     and coalesce((select max(e.created_at) from public.order_events e
                    where e.order_id = public.orders.id and e.to_status = 'requested'), created_at)
         < now() - make_interval(mins => expiry);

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

select
  exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
          and policyname = 'order media: rider reads own bill') as bill_ok,
  position('at_shop' in pg_get_functiondef('public.cancel_order(uuid,text)'::regprocedure)) > 0 as release_ok;
