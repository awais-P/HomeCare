-- ============================================================================
--  HomeCare — Supabase database setup, part 14 (admin dashboard analytics)
-- ============================================================================
--
--  Run SETUP_01 … SETUP_13 first (once). Then:
--  1. Supabase dashboard → your project → left sidebar "SQL Editor" → "+ New query".
--  2. Copy ALL of this file (Ctrl+A, Ctrl+C), paste it into the editor (Ctrl+V).
--  3. Click "Run" (or Ctrl+Enter).
--  4. The "Results" panel shows ONE row. Every column must be "true":
--
--       visits_ok | dashboard_ok
--
--  Safe to run again: it changes nothing and keeps all data.
--
--  WHAT IT ADDS
--  - The admin panel's Dashboard: users, sign-ins, riders, professionals, orders, bookings, fees,
--    14-day trends and recent activity.
--  - Website visit counting (page, referring site, phone or computer; no names, IPs or cookies).
--
--  For developers: this mirrors supabase/migrations/20261127000000_analytics.sql and is covered by
--  `npm run db:test`. Change both together.
-- ============================================================================


create table if not exists public.site_visits (
  id          bigint generated always as identity primary key,
  day         date not null default (now() at time zone 'Asia/Karachi')::date,
  path        text not null check (char_length(path) between 1 and 200),
  referrer    text check (referrer is null or char_length(referrer) <= 200),
  visitor     text not null check (visitor ~ '^[A-Za-z0-9_-]{8,64}$'),
  device      text not null check (device in ('mobile', 'desktop')),
  created_at  timestamptz not null default now()
);

create index if not exists site_visits_day_idx on public.site_visits (day);
create index if not exists site_visits_visitor_idx on public.site_visits (visitor, path, created_at);
alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

-- Called by the website on each page view. The same visitor on the same page within 30 minutes
-- counts once (refreshes and quick back-and-forth don't inflate the numbers).
create or replace function public.track_visit(p_path text, p_referrer text, p_visitor text, p_device text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_path text := left(coalesce(nullif(btrim(p_path), ''), '/'), 200);
  clean_ref text := nullif(left(lower(btrim(coalesce(p_referrer, ''))), 200), '');
begin
  if p_visitor is null or p_visitor !~ '^[A-Za-z0-9_-]{8,64}$' or p_device not in ('mobile', 'desktop') then
    return;
  end if;
  -- Tracking links are private: count them as one page.
  if clean_path like '/track/%' then
    clean_path := '/track';
  end if;
  if exists (select 1 from public.site_visits
              where visitor = p_visitor and path = clean_path and created_at > now() - interval '30 minutes') then
    return;
  end if;
  insert into public.site_visits (path, referrer, visitor, device)
  values (clean_path, clean_ref, p_visitor, p_device);
end;
$$;

revoke execute on function public.track_visit(text, text, text, text) from public;
grant execute on function public.track_visit(text, text, text, text) to anon, authenticated;

-- Everything the admin dashboard shows, in one call.
create or replace function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Karachi')::date;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not_admin' using errcode = 'P0001';
  end if;

  with days as (
    select generate_series(today - 13, today, interval '1 day')::date as d
  )
  select jsonb_build_object(
    'users', jsonb_build_object(
      'total', (select count(*) from public.profiles where full_name is not null),
      'new_today', (select count(*) from public.profiles where (created_at at time zone 'Asia/Karachi')::date = today),
      'new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'logins_today', (select count(*) from auth.users where (last_sign_in_at at time zone 'Asia/Karachi')::date = today),
      'logins_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
      'customers_ordered', (select count(distinct customer_id) from (
          select customer_id from public.orders union all select customer_id from public.ustaad_jobs) c)
    ),
    'partners', jsonb_build_object(
      'riders', (select count(*) from public.partners where role = 'rider' and status = 'approved'),
      'ustaads', (select count(*) from public.partners where role = 'ustaad' and status = 'approved'),
      'pending', (select count(*) from public.partners where status = 'pending'),
      'online_now', (select count(*) from public.partners
                      where is_online and status = 'approved' and last_seen_at > now() - interval '2 minutes')
    ),
    'orders', jsonb_build_object(
      'today', (select count(*) from public.orders where (created_at at time zone 'Asia/Karachi')::date = today),
      'active', (select count(*) from public.orders where status in ('requested', 'accepted', 'at_shop', 'on_the_way')),
      'delivered_30d', (select count(*) from public.orders where status = 'delivered' and created_at > now() - interval '30 days'),
      'cancelled_30d', (select count(*) from public.orders where status = 'cancelled' and created_at > now() - interval '30 days'),
      'fees_30d', (select coalesce(sum(delivery_fee), 0) from public.orders where status = 'delivered' and created_at > now() - interval '30 days')
    ),
    'jobs', jsonb_build_object(
      'today', (select count(*) from public.ustaad_jobs where (created_at at time zone 'Asia/Karachi')::date = today),
      'active', (select count(*) from public.ustaad_jobs where status in ('requested', 'accepted', 'on_the_way', 'arrived', 'quoted', 'in_progress')),
      'completed_30d', (select count(*) from public.ustaad_jobs where status in ('completed', 'visit_only') and created_at > now() - interval '30 days')
    ),
    'website', jsonb_build_object(
      'views_today', (select count(*) from public.site_visits where day = today),
      'views_7d', (select count(*) from public.site_visits where day > today - 7),
      'visitors_7d', (select count(distinct visitor) from public.site_visits where day > today - 7),
      'mobile_share_7d', (select round(100.0 * count(*) filter (where device = 'mobile') / nullif(count(*), 0))
                            from public.site_visits where day > today - 7),
      'top_pages', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'views', n) order by n desc)
                    from (select path, count(*) n from public.site_visits where day > today - 7
                           group by path order by n desc limit 6) t), '[]'::jsonb),
      'top_referrers', coalesce((select jsonb_agg(jsonb_build_object('referrer', referrer, 'views', n) order by n desc)
                    from (select referrer, count(*) n from public.site_visits where day > today - 7 and referrer is not null
                           group by referrer order by n desc limit 5) t), '[]'::jsonb)
    ),
    'series', (select jsonb_agg(jsonb_build_object(
        'day', d,
        'signups', (select count(*) from public.profiles where (created_at at time zone 'Asia/Karachi')::date = d),
        'orders', (select count(*) from public.orders where (created_at at time zone 'Asia/Karachi')::date = d),
        'jobs', (select count(*) from public.ustaad_jobs where (created_at at time zone 'Asia/Karachi')::date = d),
        'visits', (select count(*) from public.site_visits where day = d)
      ) order by d) from days),
    'recent', coalesce((select jsonb_agg(r order by (r ->> 'at') desc) from (select r from (
        (select jsonb_build_object('kind', 'order', 'title', 'New order ' || code, 'detail', status::text, 'at', created_at) r
           from public.orders order by created_at desc limit 6)
        union all
        (select jsonb_build_object('kind', 'job', 'title', 'New booking ' || code, 'detail', trade::text, 'at', created_at)
           from public.ustaad_jobs order by created_at desc limit 6)
        union all
        (select jsonb_build_object('kind', 'signup', 'title', 'New member ' || coalesce(full_name, ''), 'detail', 'signed up', 'at', created_at)
           from public.profiles where full_name is not null order by created_at desc limit 6)
        union all
        (select jsonb_build_object('kind', 'application', 'title', 'Partner application', 'detail', role::text, 'at', submitted_at)
           from public.partners where submitted_at is not null order by submitted_at desc limit 6)
      ) u order by (r ->> 'at') desc limit 12) x), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke execute on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;

select
  to_regclass('public.site_visits') is not null
    and has_function_privilege('anon', 'public.track_visit(text, text, text, text)', 'execute') as visits_ok,
  to_regprocedure('public.admin_dashboard()') is not null
    and not has_function_privilege('anon', 'public.admin_dashboard()', 'execute') as dashboard_ok;
