import './styles.css';
import './site/site.css';

import { StrictMode, useEffect, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import { LEGAL_DOCS, LEGAL_UPDATED, type LegalDocId } from '@homecare/shared/legal';

import { AboutPage, EarnPage, ErrandsPage, HomePage, HomeServicesPage, SafetyPage, SupportPage } from './site/pages';
import { SiteFooter, SiteHeader } from './site/ui';
import { trackPageView } from './analytics';
import { TrackPage } from './track';

const PAGES: { path: string; doc: LegalDocId }[] = [
  { path: '/terms', doc: 'terms' },
  { path: '/privacy', doc: 'privacy' },
  { path: '/delete-account', doc: 'delete-account' },
];

function LegalPage({ doc }: { doc: LegalDocId }) {
  const legal = LEGAL_DOCS[doc];
  useEffect(() => {
    document.title = `${legal.title} — HomeCare`;
  }, [legal.title]);
  return (
    <article className="doc">
      <h1>{legal.title}</h1>
      <p className="meta">Last updated {LEGAL_UPDATED}</p>
      <p className="draft">Draft — will be reviewed before launch.</p>
      <p>{legal.intro}</p>
      {legal.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {section.bullets ? (
            <ul>
              {section.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </article>
  );
}

const MARKETING: Record<string, () => ReactElement> = {
  '': HomePage,
  '/errands': ErrandsPage,
  '/home-services': HomeServicesPage,
  '/earn': EarnPage,
  '/safety': SafetyPage,
  '/about': AboutPage,
  '/support': SupportPage,
};

function App() {
  const path = window.location.pathname.replace(/\/$/, '');
  const page = PAGES.find((p) => path === p.path);
  const track = /^\/track\/([0-9a-f]{64})$/.exec(path)?.[1];
  const Marketing = MARKETING[path] ?? HomePage;
  return (
    <>
      <SiteHeader />
      {track ? (
        <main className="doc-main">
          <TrackPage token={track} />
        </main>
      ) : page ? (
        <main className="doc-main">
          <LegalPage doc={page.doc} />
        </main>
      ) : (
        <main>
          <Marketing />
        </main>
      )}
      <SiteFooter />
    </>
  );
}

trackPageView();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
