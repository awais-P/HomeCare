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
