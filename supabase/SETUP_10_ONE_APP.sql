-- ============================================================================
--  HomeCare — Supabase database setup, part 10 (one app for customers and partners)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_09 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. The column must be "true":
--
--       one_app_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT CHANGES
--  - Riders and ustaads now use the same HomeCare app as customers (partner mode). Order and job
--    notifications for partners go to the phone they use HomeCare on.
--
--  For developers: this mirrors supabase/migrations/20261123000000_one_app.sql and is covered by
--  `npm run db:test`. Change both together.
-- ============================================================================

-- One app for customers and partners: a phone registers its push token once, whichever mode it is
-- in, so a notification for either side goes to every phone the person is signed in on. The API
-- adds the queued row's `app` to the message so the phone opens the right screen.
create or replace function public.enqueue_notification(p_user uuid, p_app text, p_kind text, p_order uuid, p_params jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is not null and exists (select 1 from public.push_tokens where user_id = p_user) then
    insert into public.notification_outbox (user_id, app, kind, order_id, params)
    values (p_user, p_app, p_kind, p_order, coalesce(p_params, '{}'));
  end if;
end;
$$;

revoke execute on function public.enqueue_notification(uuid, text, text, uuid, jsonb) from public, anon, authenticated;

-- Tell every admin once (they have one app now, so one queued notification each).
create or replace function public.notify_admins(p_kind text, p_order uuid, p_params jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a record;
begin
  for a in select user_id from public.admins loop
    perform public.enqueue_notification(a.user_id, 'customer', p_kind, p_order, p_params);
  end loop;
end;
$$;

revoke execute on function public.notify_admins(text, uuid, jsonb) from public, anon, authenticated;

select position('and app = p_app' in pg_get_functiondef('public.enqueue_notification(uuid,text,text,uuid,jsonb)'::regprocedure)) = 0
  as one_app_ok;
