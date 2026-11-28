// Privacy-friendly page view counting for the admin dashboard (Supabase track_visit).
// Sends only: the page path, the referring site's name (e.g. "linkedin.com"), phone or computer,
// and a random id kept in this browser. No names, cookies or IP addresses are stored.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const VISITOR_KEY = 'hc-visitor';

function visitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      id = crypto.randomUUID().replace(/-/g, '');
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    // Storage blocked (private mode): count the view with a one-off id.
    return Math.random().toString(36).slice(2, 14).padEnd(8, '0');
  }
}

function referrerHost(): string | null {
  try {
    if (!document.referrer) return null;
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host && host !== location.hostname ? host : null;
  } catch {
    return null;
  }
}

export function trackPageView() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  // Local testing doesn't count.
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const body = {
    p_path: location.pathname.replace(/\/$/, '') || '/',
    p_referrer: referrerHost(),
    p_visitor: visitorId(),
    p_device: matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop',
  };
  void fetch(`${SUPABASE_URL}/rest/v1/rpc/track_visit`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => undefined);
}
