import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { LiveMap } from './live-map';
import { Login } from './login';
import { JobsView } from './jobs-view';
import { OrdersView } from './orders-view';
import { PartnersView } from './partners-view';
import { SafetyView } from './safety-view';
import { SettingsView } from './settings-view';
import { isConfigured, supabase } from './supabase';
import { LogoTile, Wordmark } from './logo';
import { DashboardView } from './dashboard-view';
import { Icon, type IconName } from './ui';

type View = 'dashboard' | 'orders' | 'jobs' | 'safety' | 'applications' | 'partners' | 'map' | 'settings';

const GROUPS: { title: string; items: { id: View; label: string; icon: IconName }[] }[] = [
  { title: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  {
    title: 'Operations',
    items: [
      { id: 'orders', label: 'Orders', icon: 'orders' },
      { id: 'jobs', label: 'Home service jobs', icon: 'jobs' },
      { id: 'map', label: 'Live map', icon: 'map' },
      { id: 'safety', label: 'Safety', icon: 'safety' },
    ],
  },
  {
    title: 'People',
    items: [
      { id: 'applications', label: 'Applications', icon: 'applications' },
      { id: 'partners', label: 'Partners', icon: 'partners' },
    ],
  },
  { title: 'System', items: [{ id: 'settings', label: 'Settings', icon: 'settings' }] },
];

const TITLES: Record<View, string> = Object.fromEntries(GROUPS.flatMap((g) => g.items.map((i) => [i.id, i.label]))) as Record<View, string>;

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState<'checking' | 'yes' | 'no'>('checking');
  const [view, setView] = useState<View>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (active) setAdmin(!error && data === true ? 'yes' : 'no');
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (!isConfigured) {
    return (
      <div className="login">
        <div className="card login-card">
          <p className="error">Missing Supabase settings. Copy apps/admin/.env.example to apps/admin/.env and restart.</p>
        </div>
      </div>
    );
  }
  if (!ready) return null;
  if (!session) return <Login />;
  if (admin === 'checking') return <p className="muted center">Checking access…</p>;
  if (admin === 'no') {
    return (
      <div className="login">
        <div className="card login-card stack">
          <h2>Not an admin</h2>
          <p className="muted">
            This account isn&apos;t in the admins list. Ask the project owner to add it (see docs/SUPABASE_SETUP.md).
          </p>
          <button className="btn ghost" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const go = (next: View) => {
    setView(next);
    setMenuOpen(false);
  };

  return (
    <div className={`admin ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <LogoTile size={32} /> <Wordmark suffix="Admin" onBrand />
        </div>
        <nav className="sidebar-nav" aria-label="Admin pages">
          {GROUPS.map((g) => (
            <div key={g.title} className="nav-group">
              <p className="nav-title">{g.title}</p>
              {g.items.map((item) => (
                <button key={item.id} className={`nav-item ${view === item.id ? 'active' : ''}`} onClick={() => go(item.id)}>
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <p className="small">Signed in as admin</p>
          <button className="nav-item" onClick={() => void supabase.auth.signOut()}>
            <Icon name="logout" />
            Sign out
          </button>
        </div>
      </aside>
      <button className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
      <div className="main">
        <header className="pagebar">
          <button className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <h1>{TITLES[view]}</h1>
          <span className="pagebar-tag">HomeCare · Islamabad & Rawalpindi</span>
        </header>
        <main className="content">
          {view === 'dashboard' ? <DashboardView onOpen={go} /> : null}
          {view === 'applications' ? <PartnersView key="apps" title="Waiting for review" statuses={['pending']} /> : null}
          {view === 'partners' ? (
            <PartnersView key="partners" title="All partners" statuses={['approved', 'suspended', 'rejected', 'pending', 'draft']} />
          ) : null}
          {view === 'map' ? <LiveMap /> : null}
          {view === 'orders' ? <OrdersView /> : null}
          {view === 'jobs' ? <JobsView /> : null}
          {view === 'safety' ? <SafetyView /> : null}
          {view === 'settings' ? <SettingsView /> : null}
        </main>
      </div>
    </div>
  );
}
