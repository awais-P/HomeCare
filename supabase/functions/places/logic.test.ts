// node --no-warnings --test supabase/functions/places/logic.test.ts  (npm run places:test)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cacheKey, fromComponents, parseAutocomplete, parseDetails, parseGeocode, parseRequest } from './logic.ts';

const G10 = { latitude: 33.676, longitude: 73.015 };

test('requests are checked: short queries, bad session ids and pins outside Pakistan are refused', () => {
  assert.equal(parseRequest({ action: 'search', query: 'a', session: 'abcdefgh12' }), null);
  assert.equal(parseRequest({ action: 'search', query: 'Centaurus', session: 'bad id' }), null);
  assert.equal(parseRequest({ action: 'reverse', at: { latitude: 51.5, longitude: -0.1 } }), null);
  assert.equal(parseRequest({ action: 'details', placeId: 'x', session: 'abcdefgh12' }), null);
  assert.deepEqual(parseRequest({ action: 'search', query: '  Giga   Mall ', session: 'abcdefgh12', language: 'ur', near: G10 }), {
    action: 'search',
    query: 'Giga Mall',
    session: 'abcdefgh12',
    language: 'ur',
    near: G10,
  });
});

test('cache keys: same search text shares one entry, pins are rounded to about 11 m', () => {
  const a = parseRequest({ action: 'search', query: 'F-7 Markaz', session: 'abcdefgh12' })!;
  const b = parseRequest({ action: 'search', query: 'f-7 markaz', session: 'zzzzzzzz99' })!;
  assert.equal(cacheKey(a), cacheKey(b));
  const p1 = parseRequest({ action: 'reverse', at: { latitude: 33.67601, longitude: 73.01502 } })!;
  const p2 = parseRequest({ action: 'reverse', at: { latitude: 33.67604, longitude: 73.01498 } })!;
  assert.equal(cacheKey(p1), cacheKey(p2));
});

test('autocomplete suggestions keep the main and secondary text, without ", Pakistan"', () => {
  const s = parseAutocomplete({
    suggestions: [
      { placePrediction: { placeId: 'ChIJ_centaurus01', text: { text: 'The Centaurus, Jinnah Avenue, Islamabad, Pakistan' }, structuredFormat: { mainText: { text: 'The Centaurus' }, secondaryText: { text: 'Jinnah Avenue, Islamabad, Pakistan' } } } },
      { queryPrediction: { text: { text: 'centaurus mall food' } } },
    ],
  });
  assert.deepEqual(s, [{ id: 'ChIJ_centaurus01', placeId: 'ChIJ_centaurus01', title: 'The Centaurus', subtitle: 'Jinnah Avenue, Islamabad' }]);
});

test('address components map to house, street, area and city', () => {
  assert.deepEqual(
    fromComponents([
      { long_name: '12', types: ['street_number'] },
      { long_name: 'Street 5', types: ['route'] },
      { long_name: 'G-10/2', types: ['sublocality_level_1', 'sublocality'] },
      { long_name: 'Islamabad', types: ['locality'] },
    ]),
    { house: '12', street: 'Street 5', area: 'G-10/2', city: 'Islamabad' },
  );
});

test('place details give the exact location and keep the tapped title', () => {
  const req = parseRequest({ action: 'details', placeId: 'ChIJ_centaurus01', session: 'abcdefgh12', title: 'The Centaurus', subtitle: 'Jinnah Avenue, Islamabad' })!;
  const place = parseDetails(
    { id: 'ChIJ_centaurus01', formattedAddress: 'Jinnah Ave, F-8/4, Islamabad', location: { latitude: 33.7077, longitude: 73.0498 }, addressComponents: [{ longText: 'F-8/4', types: ['sublocality_level_1'] }, { longText: 'Islamabad', types: ['locality'] }] },
    req as Extract<typeof req, { action: 'details' }>,
  );
  assert.equal(place?.title, 'The Centaurus');
  assert.deepEqual(place?.coordinate, { latitude: 33.7077, longitude: 73.0498 });
  assert.equal(place?.area, 'F-8/4');
});

test('pin lookups keep the exact pin and skip bare plus codes', () => {
  const place = parseGeocode(
    {
      results: [
        { place_id: 'plus', formatted_address: 'M2Q8+9W Islamabad', types: ['plus_code'], address_components: [] },
        { place_id: 'ChIJ_street', formatted_address: 'Street 5, G-10/2, Islamabad, Pakistan', types: ['route'], address_components: [{ long_name: 'Street 5', types: ['route'] }, { long_name: 'G-10/2', types: ['sublocality_level_1'] }, { long_name: 'Islamabad', types: ['locality'] }] },
      ],
    },
    G10,
  );
  assert.equal(place?.title, 'Street 5');
  assert.equal(place?.subtitle, 'G-10/2, Islamabad');
  assert.deepEqual(place?.coordinate, G10);
  assert.equal(parseGeocode({ results: [] }, G10), null);
});
