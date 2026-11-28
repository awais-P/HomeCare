// Pure helpers for the `places` Edge Function (tested with `npm run places:test`, no network).

export type LatLng = { latitude: number; longitude: number };

/** The app's Place shape (packages/shared/src/location/geocoding.ts). */
export type Place = {
  id: string;
  title: string;
  subtitle: string;
  coordinate: LatLng;
  house?: string;
  street?: string;
  area?: string;
  city?: string;
};

/** A search suggestion: no coordinate yet (one details call when tapped). */
export type Suggestion = { id: string; placeId: string; title: string; subtitle: string };

export type PlacesRequest =
  | { action: 'search'; query: string; session: string; language: 'en' | 'ur'; near?: LatLng }
  | { action: 'details'; placeId: string; session: string; language: 'en' | 'ur'; title: string; subtitle: string }
  | { action: 'reverse'; at: LatLng; language: 'en' | 'ur' };

/** Islamabad + Rawalpindi (searches are limited to this box). */
export const TWIN_CITIES = { low: { latitude: 33.4, longitude: 72.75 }, high: { latitude: 33.85, longitude: 73.35 } };

/** How long cached answers are reused. */
export const CACHE_DAYS = { search: 7, details: 30, reverse: 30 } as const;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const inPakistan = (p: LatLng) => p.latitude > 23 && p.latitude < 38 && p.longitude > 60 && p.longitude < 78;
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

function latLng(v: unknown): LatLng | null {
  if (!v || typeof v !== 'object') return null;
  const { latitude, longitude } = v as Record<string, unknown>;
  if (!isNum(latitude) || !isNum(longitude)) return null;
  const p = { latitude, longitude };
  return inPakistan(p) ? p : null;
}

/** Checks and normalises the app's request; null means "bad request". */
export function parseRequest(body: unknown): PlacesRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const language = b.language === 'ur' ? 'ur' : 'en';
  const session = cleanText(b.session, 64);
  if (b.action === 'search') {
    const query = cleanText(b.query, 100);
    if (query.length < 2 || !/^[A-Za-z0-9_-]{8,64}$/.test(session)) return null;
    const near = latLng(b.near);
    return { action: 'search', query, session, language, ...(near ? { near } : {}) };
  }
  if (b.action === 'details') {
    const placeId = cleanText(b.placeId, 300);
    if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId) || !/^[A-Za-z0-9_-]{8,64}$/.test(session)) return null;
    return { action: 'details', placeId, session, language, title: cleanText(b.title, 150), subtitle: cleanText(b.subtitle, 200) };
  }
  if (b.action === 'reverse') {
    const at = latLng(b.at);
    return at ? { action: 'reverse', at, language } : null;
  }
  return null;
}

/** Cache key: searches by normalised text, details by place id, pins rounded to ~11 m. */
export function cacheKey(req: PlacesRequest): string {
  if (req.action === 'search') return `search:${req.language}:${req.query.toLowerCase()}`;
  if (req.action === 'details') return `details:${req.language}:${req.placeId}`;
  return `reverse:${req.language}:${req.at.latitude.toFixed(4)},${req.at.longitude.toFixed(4)}`;
}

/** Places API (New) Autocomplete → suggestions. */
export function parseAutocomplete(json: unknown): Suggestion[] {
  const list = (json as { suggestions?: unknown[] })?.suggestions ?? [];
  const out: Suggestion[] = [];
  for (const s of list) {
    const p = (s as { placePrediction?: Record<string, unknown> }).placePrediction;
    if (!p || typeof p.placeId !== 'string') continue;
    const fmt = p.structuredFormat as { mainText?: { text?: string }; secondaryText?: { text?: string } } | undefined;
    const full = (p.text as { text?: string } | undefined)?.text ?? '';
    const title = fmt?.mainText?.text || full.split(',')[0] || '';
    const subtitle = fmt?.secondaryText?.text || full.split(',').slice(1).join(',').trim();
    if (title) out.push({ id: p.placeId, placeId: p.placeId, title, subtitle: subtitle.replace(/,?\s*Pakistan$/i, '') });
  }
  return out.slice(0, 8);
}

type Component = { long_name?: string; longText?: string; types?: string[] };

/** Google address components (Geocoding or Places) → house / street / area / city. */
export function fromComponents(components: Component[] | undefined) {
  const get = (...types: string[]) => {
    for (const t of types) {
      const c = components?.find((x) => x.types?.includes(t));
      const text = c?.long_name ?? c?.longText;
      if (text) return text;
    }
    return undefined;
  };
  return {
    house: get('street_number', 'premise', 'subpremise'),
    street: get('route'),
    area: get('sublocality_level_1', 'sublocality', 'neighborhood', 'sublocality_level_2'),
    city: get('locality', 'administrative_area_level_3', 'administrative_area_level_2'),
  };
}

const unique = (parts: (string | undefined)[]) => [...new Set(parts.filter((p): p is string => Boolean(p)))];

/** Places API (New) Place Details → Place (title/subtitle from the tapped suggestion). */
export function parseDetails(json: unknown, req: Extract<PlacesRequest, { action: 'details' }>): Place | null {
  const j = json as { id?: string; formattedAddress?: string; location?: unknown; addressComponents?: Component[] };
  const coordinate = latLng(j?.location);
  if (!coordinate) return null;
  const parts = fromComponents(j.addressComponents);
  const title = req.title || j.formattedAddress?.split(',')[0] || parts.area || parts.city || 'Pin';
  const subtitle = req.subtitle || unique([parts.street, parts.area, parts.city]).filter((p) => p !== title).join(', ');
  return { id: j.id ?? req.placeId, title, subtitle, coordinate, ...parts };
}

/** Geocoding API reverse lookup → Place at the exact pin (skips bare plus codes). */
export function parseGeocode(json: unknown, at: LatLng): Place | null {
  const results = ((json as { results?: unknown[] })?.results ?? []) as {
    place_id?: string;
    formatted_address?: string;
    address_components?: Component[];
    types?: string[];
  }[];
  const best = results.find((r) => !r.types?.includes('plus_code')) ?? results[0];
  if (!best) return null;
  const parts = fromComponents(best.address_components);
  const streetLine = [parts.house, parts.street].filter(Boolean).join(' ');
  const firstLine = best.formatted_address?.split(',')[0]?.trim();
  const title = streetLine || (firstLine && !/^[A-Z0-9]{4}\+/.test(firstLine) ? firstLine : '') || parts.area || parts.city || 'Pin';
  const subtitle = unique([parts.area, parts.city]).filter((p) => p !== title).join(', ');
  return { id: best.place_id ?? `pin:${at.latitude.toFixed(5)},${at.longitude.toFixed(5)}`, title, subtitle, coordinate: at, ...parts };
}
