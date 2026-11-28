import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';
import { BarChart, Icon, LineChart, type IconName } from './ui';

type Dashboard = {
  users: { total: number; new_today: number; new_7d: number; logins_today: number; logins_7d: number; customers_ordered: number };
  partners: { riders: number; ustaads: number; pending: number; online_now: number };
  orders: { today: number; active: number; delivered_30d: number; cancelled_30d: number; fees_30d: number };
  jobs: { today: number; active: number; completed_30d: number };
  website: {
    views_today: number;
    views_7d: number;
    visitors_7d: number;
    mobile_share_7d: number | null;
    top_pages: { path: string; views: number }[];
    top_referrers: { referrer: string; views: number }[];
  };
  series: { day: string; signups: number; orders: number; jobs: number; visits: number }[];
  recent: { kind: 'order' | 'job' | 'signup' | 'application'; title: string; detail: string; at: string }[];
};

const BLUE = '#1F4FA3';
const AMBER = '#F5A623';
const GREEN = '#1E9E5A';
const PURPLE = '#6E4BD8';

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} d ago`;
};

const RECENT_ICON: Record<Dashboard['recent'][number]['kind'], IconName> = {
  order: 'orders',
  job: 'jobs',
  signup: 'users',
  application: 'applications',
};

/** Overview: the numbers that matter, 14-day trends, website traffic and what just happened. */
export function DashboardView({ onOpen }: { onOpen: (view: 'orders' | 'jobs' | 'applications' | 'map') => void }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: d, error: e } = await supabase.rpc('admin_dashboard');
    if (e) setError(e.message.includes('admin_dashboard') ? 'Run supabase/SETUP_14_ANALYTICS.sql in the Supabase SQL Editor to turn on the dashboard.' : e.message);
    else {
      setError(null);
      setData(d as Dashboard);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  if (error) return <p className="error card">{error}</p>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  const days = data.series.map((s) => s.day);
  const money = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

  return (
    <div className="dash">
      <div className="kpis">
        <Kpi color={BLUE} icon="users" value={data.users.total} label="Members" note={`+${data.users.new_7d} this week`} />
        <Kpi color="#0F2A5A" icon="login" value={data.users.logins_today} label="Sign-ins today" note={`${data.users.logins_7d} in 7 days`} />
        <Kpi color={AMBER} dark icon="orders" value={data.orders.today + data.jobs.today} label="Orders & bookings today" note={`${data.orders.active + data.jobs.active} active now`} />
        <Kpi color={GREEN} icon="online" value={data.partners.online_now} label="Partners online now" note={`${data.partners.riders} riders · ${data.partners.ustaads} pros`} />
      </div>

      <div className="stats">
        <Stat label="Approved riders" value={data.partners.riders} />
        <Stat label="Approved professionals" value={data.partners.ustaads} />
        <Stat label="Applications waiting" value={data.partners.pending} accent={data.partners.pending > 0} onClick={() => onOpen('applications')} />
        <Stat label="Customers who ordered" value={data.users.customers_ordered} />
        <Stat label="Delivered (30 days)" value={data.orders.delivered_30d} onClick={() => onOpen('orders')} />
        <Stat label="Jobs completed (30 days)" value={data.jobs.completed_30d} onClick={() => onOpen('jobs')} />
        <Stat label="Cancelled orders (30 days)" value={data.orders.cancelled_30d} />
        <Stat label="Delivery fees (30 days)" value={money(data.orders.fees_30d)} />
      </div>

      <div className="dash-grid">
        <section className="panel span-2">
          <header className="panel-head">
            <h2>Activity, last 14 days</h2>
          </header>
          <LineChart
            days={days}
            lines={[
              { label: 'Orders', color: BLUE, values: data.series.map((s) => s.orders) },
              { label: 'Bookings', color: PURPLE, values: data.series.map((s) => s.jobs) },
              { label: 'Sign-ups', color: AMBER, values: data.series.map((s) => s.signups) },
            ]}
          />
        </section>

        <section className="panel">
          <header className="panel-head">
            <h2>Website traffic</h2>
            <span className="muted small">last 7 days</span>
          </header>
          <div className="mini-stats">
            <div>
              <b>{data.website.views_today}</b>
              <span>views today</span>
            </div>
            <div>
              <b>{data.website.views_7d}</b>
              <span>views</span>
            </div>
            <div>
              <b>{data.website.visitors_7d}</b>
              <span>visitors</span>
            </div>
            <div>
              <b>{data.website.mobile_share_7d ?? 0}%</b>
              <span>on phones</span>
            </div>
          </div>
          <BarChart days={days} values={data.series.map((s) => s.visits)} color={BLUE} />
          <h3>Top pages</h3>
          {data.website.top_pages.length ? (
            <ul className="toplist">
              {data.website.top_pages.map((p) => (
                <li key={p.path}>
                  <span className="mono">{p.path}</span>
                  <b>{p.views}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">No visits yet.</p>
          )}
          {data.website.top_referrers.length ? (
            <>
              <h3>Coming from</h3>
              <ul className="toplist">
                {data.website.top_referrers.map((r) => (
                  <li key={r.referrer}>
                    <span>{r.referrer}</span>
                    <b>{r.views}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <section className="panel span-3">
          <header className="panel-head">
            <h2>Recent activity</h2>
            <button className="btn ghost small" onClick={() => void load()}>
              Refresh
            </button>
          </header>
          {data.recent.length ? (
            <ul className="activity">
              {data.recent.map((r, i) => (
                <li key={i}>
                  <span className={`activity-icon activity-${r.kind}`}>
                    <Icon name={RECENT_ICON[r.kind]} size={18} />
                  </span>
                  <div>
                    <b>{r.title}</b>
                    <span className="muted small"> · {r.detail.replace(/_/g, ' ')}</span>
                  </div>
                  <span className="muted small">{ago(r.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Nothing yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ color, icon, value, label, note, dark = false }: { color: string; icon: IconName; value: number; label: string; note: string; dark?: boolean }) {
  return (
    <div className={`kpi ${dark ? 'kpi-dark-text' : ''}`} style={{ background: color }}>
      <div>
        <div className="kpi-value">{value.toLocaleString('en-PK')}</div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-note">{note}</div>
      </div>
      <span className="kpi-icon">
        <Icon name={icon} size={34} />
      </span>
    </div>
  );
}

function Stat({ label, value, accent = false, onClick }: { label: string; value: number | string; accent?: boolean; onClick?: () => void }) {
  const body = (
    <>
      <span className="stat-value">{typeof value === 'number' ? value.toLocaleString('en-PK') : value}</span>
      <span className="stat-label">{label}</span>
    </>
  );
  return onClick ? (
    <button className={`stat ${accent ? 'stat-accent' : ''}`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={`stat ${accent ? 'stat-accent' : ''}`}>{body}</div>
  );
}
