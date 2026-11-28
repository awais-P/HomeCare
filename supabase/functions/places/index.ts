// Supabase Edge Function: address search with Google, for the HomeCare app.
//
// POST { action: 'search', query, session, language, near? }   → { suggestions }
// POST { action: 'details', placeId, session, language, title, subtitle } → { place }
// POST { action: 'reverse', at, language }                     → { place }
// Any time Google can't be used (no key, daily limit reached, Google error) the answer is
// { fallback: true } and the app uses OpenStreetMap instead, so search never breaks.
//
// Secrets: GOOGLE_MAPS_KEY (restricted to Places API (New) + Geocoding API). Signed-in users only.
// Answers are cached for everyone in public.place_cache (service role), so each place is fetched
// from Google once; only real Google calls count towards the per-person daily limit.

import { createClient } from 'npm:@supabase/supabase-js@2';

import { CACHE_DAYS, cacheKey, parseAutocomplete, parseDetails, parseGeocode, parseRequest, TWIN_CITIES, type PlacesRequest } from './logic.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const fallback = (reason: string) => json({ fallback: true, reason });

async function callGoogle(key: string, req: PlacesRequest): Promise<unknown> {
  if (req.action === 'search') {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: JSON.stringify({
        input: req.query,
        sessionToken: req.session,
        languageCode: req.language,
        includedRegionCodes: ['pk'],
        locationRestriction: { rectangle: TWIN_CITIES },
        ...(req.near ? { origin: req.near } : {}),
      }),
    });
    if (!res.ok) throw new Error(`google_${res.status}`);
    return { suggestions: parseAutocomplete(await res.json()) };
  }
  if (req.action === 'details') {
    // Essentials fields only (no displayName): the title comes from the tapped suggestion.
    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(req.placeId)}?sessionToken=${req.session}&languageCode=${req.language}`;
    const res = await fetch(url, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'id,formattedAddress,location,addressComponents' },
    });
    if (!res.ok) throw new Error(`google_${res.status}`);
    const place = parseDetails(await res.json(), req);
    if (!place) throw new Error('google_no_location');
    return { place };
  }
  const url =
    `https://maps.googleapis.com/maps/api/geocode/json?latlng=${req.at.latitude},${req.at.longitude}` +
    `&language=${req.language}&key=${key}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`google_${res.status}`);
  const data = (await res.json()) as { status?: string };
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') throw new Error(`google_${data.status}`);
  return { place: parseGeocode(data, req.at) };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = request.headers.get('Authorization') ?? '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: userData } = await asUser.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
  if (!userData?.user) return json({ error: 'not_signed_in' }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const req = parseRequest(body);
  if (!req) return json({ error: 'bad_request' }, 400);

  const key = Deno.env.get('GOOGLE_MAPS_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key || !serviceKey) return fallback('not_configured');
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // 1. Cached answer (free, shared by everyone).
  const ck = cacheKey(req);
  const since = new Date(Date.now() - CACHE_DAYS[req.action] * 86_400_000).toISOString();
  const { data: cached } = await admin.from('place_cache').select('payload').eq('key', ck).gte('created_at', since).maybeSingle();
  if (cached?.payload) return json({ ...(cached.payload as object), cached: true });

  // 2. A Google call: counts towards the person's daily limit.
  const quota = await asUser.rpc('places_take_quota');
  if (quota.error) return fallback(quota.error.message.includes('places_limit') ? 'limit' : 'quota_failed');

  try {
    const payload = await callGoogle(key, req);
    await admin.from('place_cache').upsert({ key: ck, payload, created_at: new Date().toISOString() });
    return json(payload);
  } catch (e) {
    console.error('places', req.action, (e as Error).message);
    return fallback('google_failed');
  }
});
