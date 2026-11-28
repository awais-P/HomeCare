# Maps and address search (hybrid)

| Part | Uses | Cost |
| --- | --- | --- |
| Map display | MapLibre + OpenStreetMap tiles (OpenFreeMap) | Free |
| Nearby riders, dispatch, live tracking | Our database (PostGIS) + phone GPS | Free, no API calls |
| Rider navigation | Opens the Google Maps app | Free |
| **Address search** | **Google Places Autocomplete (New)** via the `places` Edge Function | ~1 billable lookup per search (session) |
| **Pin → address** | **Google Geocoding** via the same function | Cached per ~11 m for 30 days |
| Fallback for both | OpenStreetMap Nominatim | Free |

How it stays cheap and safe:
- The Google key lives only in Supabase secrets; the app never sees it.
- One **session** per search: the typing and the tapped result count as one lookup.
- Answers are **cached for everyone** (`place_cache`): a place is fetched from Google once.
- A **daily limit per person** (`places_daily_limit`, 80 Google calls; cached answers are free).
- If Google isn't set up, the limit is reached or Google fails, the app quietly uses OpenStreetMap.
- Set **daily quota caps** in Google Cloud as a hard ceiling (below).

## Switching it on (~10 minutes)

1. **Database:** run [`supabase/SETUP_15_PLACES.sql`](../supabase/SETUP_15_PLACES.sql) in the SQL Editor (both columns `true`).
2. **Google Cloud** (HomeCare project):
   - **Billing → Link a billing account** (Google requires a card even for the free usage).
   - **APIs & Services → Library:** enable **Places API (New)** and **Geocoding API**.
   - **Credentials → Create credentials → API key.** Edit it: **API restrictions → Restrict key** →
     tick only *Places API (New)* and *Geocoding API*. (Application restrictions: none — the key is
     used from Supabase's servers.)
   - **Quotas** (APIs & Services → each API → Quotas): set a daily cap, e.g. Places
     Autocomplete 300/day, Place Details 300/day, Geocoding 300/day.
   - **Billing → Budgets & alerts:** a $5 budget with an email alert.
3. **Supabase → Edge Functions → Secrets:** add `GOOGLE_MAPS_KEY` = the key. Don't paste it in chats.
4. **Deploy** (repo root):

   ```bash
   npx supabase functions deploy places --project-ref pvpxyvfyvinywidmgtno --use-api
   ```

No app rebuild is needed for steps 1–4: the app asks the function first and falls back by itself.
(The APK must be one built after this change, so it knows to ask the function.)

## Checking it

- Supabase → Edge Functions → **places** → **Logs** (Google errors are logged as `google_…`).
- Table `place_cache` fills up as people search; `places_usage` shows calls per person per day.
- `npm run places:test` checks the request checks and Google response parsing (no network).
