import { useState, type ReactNode } from 'react';

import { LogoTile, Wordmark } from '../logo';
import { CONTACT, DOWNLOAD_URL, FOOTER, NAV, type Card, type Faq, type IconName, type Person } from './content';

/* Simple line icons (24×24, stroke = currentColor). */
const ICONS: Record<IconName, string> = {
  bag: 'M6 8h12l-1 12H7L6 8zm3 0V6a3 3 0 0 1 6 0v2',
  tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8V20h3.2l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.3-.6-.6-2.3z',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM7.5 10.5l6 6',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4',
  map: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  chat: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  id: 'M3 6h18v12H3zM8 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M14 10h4M14 13h3',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  bike: 'M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15l4-7h5l3 7M9 8H7M15 8l-3 7',
  sos: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v6M12 16.5v.5',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a3 3 0 0 1 3-3h7M18 9v6a3 3 0 0 1-3 3H8',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export function DownloadButton({ light = false, label = 'Download the app' }: { light?: boolean; label?: string }) {
  return (
    <a className={`btn ${light ? 'btn-light' : 'btn-primary'}`} href={DOWNLOAD_URL}>
      {label}
    </a>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <a href="/" className="brand" aria-label="HomeCare home">
          <LogoTile size={34} /> <Wordmark />
        </a>
        <nav className={`site-nav ${open ? 'open' : ''}`} aria-label="Main">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className={path === item.href ? 'active' : undefined}>
              {item.label}
            </a>
          ))}
          <DownloadButton label="Get the app" />
        </nav>
        <button className="menu-toggle" aria-expanded={open} aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <a href="/" className="brand brand-light" aria-label="HomeCare home">
            <LogoTile size={34} /> <Wordmark onBrand />
          </a>
          <p className="footer-tag">Everything you need, at your doorstep. Now in {CONTACT.cities.join(' & ')}.</p>
        </div>
        <div className="footer-cols">
          {FOOTER.map((col) => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              {col.links.map((l) => (
                <a key={l.href + l.label} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <p className="footer-note">
          HomeCare connects customers with independent, verified riders and home professionals. © {new Date().getFullYear()} HomeCare.
        </p>
      </div>
    </footer>
  );
}

/** Big headline with an amber highlight, like the reference's hero. */
export function Hero({
  highlight,
  rest,
  sub,
  aside,
  cta,
}: {
  highlight: string;
  rest: string;
  sub: string;
  aside?: ReactNode;
  cta?: ReactNode;
}) {
  return (
    <section className="hero">
      <div className="wrap hero-row">
        <div className="hero-text">
          <h1>
            <mark>{highlight}</mark> {rest}
          </h1>
          <p className="lead">{sub}</p>
          <div className="hero-cta">{cta ?? <DownloadButton light />}</div>
        </div>
        {aside ? <div className="hero-aside">{aside}</div> : null}
      </div>
    </section>
  );
}

export function Section({
  id,
  eyebrow,
  title,
  intro,
  tone = 'plain',
  children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  tone?: 'plain' | 'soft';
  children: ReactNode;
}) {
  return (
    <section id={id} className={`section ${tone === 'soft' ? 'section-soft' : ''}`}>
      <div className="wrap">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
        {intro ? <p className="section-intro">{intro}</p> : null}
        {children}
      </div>
    </section>
  );
}

export function Cards({ items, columns = 3 }: { items: Card[]; columns?: 2 | 3 | 4 }) {
  return (
    <div className={`cards cols-${columns}`}>
      {items.map((c) => (
        <article key={c.title} className="card">
          <span className="card-icon">
            <Icon name={c.icon} />
          </span>
          <h3>{c.title}</h3>
          <p>{c.body}</p>
          {c.links ? (
            <p className="card-links">
              {c.links.map((l) => (
                <a key={l.href + l.label} href={l.href}>
                  {l.label} →
                </a>
              ))}
            </p>
          ) : null}
        </article>
      ))}
    </div>
  );
}

/** Team photos; a photo with a LinkedIn link opens the profile in a new tab. */
export function Team({ people }: { people: Person[] }) {
  return (
    <div className="team">
      {people.map((p) => {
        const initials = p.name
          .split(/\s+/)
          .map((w) => w[0])
          .slice(0, 2)
          .join('');
        const body = (
          <>
            {p.photo ? <img src={p.photo} alt={p.name} className="team-photo" loading="lazy" /> : <span className="team-photo team-initials">{initials}</span>}
            <h3>{p.name}</h3>
            <p>{p.role}</p>
            {p.linkedin ? <span className="team-link">LinkedIn →</span> : null}
          </>
        );
        return p.linkedin ? (
          <a key={p.name} className="team-card" href={p.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on LinkedIn`}>
            {body}
          </a>
        ) : (
          <div key={p.name} className="team-card">
            {body}
          </div>
        );
      })}
    </div>
  );
}

export function Steps({ items }: { items: Card[] }) {
  return (
    <ol className="steps">
      {items.map((s, i) => (
        <li key={s.title} className="step">
          <span className="step-num">{i + 1}</span>
          <div>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Checklist({ items }: { items: string[] }) {
  return (
    <ul className="checklist">
      {items.map((i) => (
        <li key={i}>
          <Icon name="check" size={20} />
          {i}
        </li>
      ))}
    </ul>
  );
}

/** Blue band with the app download, used at the bottom of every page. */
export function DownloadBand({ title = 'Get HomeCare on your phone', body = 'Errands, home repairs and a way to earn, all in one app.' }: { title?: string; body?: string }) {
  return (
    <section id="download" className="band">
      <div className="wrap band-row">
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
          <p className="band-note">Android app coming soon to Google Play.</p>
        </div>
        <DownloadButton light />
      </div>
    </section>
  );
}

/** A phone drawn in CSS showing the app: map, search pulse and the rider card. */
export function PhoneMock({ mode = 'customer' }: { mode?: 'customer' | 'rider' }) {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div className="phone-map">
          <span className="pulse" />
          <span className="pin" />
          <span className="dot d1" />
          <span className="dot d2" />
          <span className="dot d3" />
          {mode === 'rider' ? <span className="online-pill">● Online</span> : null}
        </div>
        <div className="phone-sheet">
          {mode === 'customer' ? (
            <>
              <div className="ph-row">
                <span className="ph-avatar">AK</span>
                <div>
                  <b>Ahmed · Motorbike</b>
                  <small>★ 4.9 · CNIC verified</small>
                </div>
              </div>
              <div className="ph-eta">Arriving in about 6 min</div>
              <div className="ph-buttons">
                <span>Call</span>
                <span>Chat</span>
              </div>
            </>
          ) : (
            <>
              <div className="ph-offer">New order · 1.2 km</div>
              <b>Groceries from Ali Kiryana</b>
              <small>Delivery fee Rs 180</small>
              <div className="ph-buttons">
                <span>Skip</span>
                <span>Accept</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
