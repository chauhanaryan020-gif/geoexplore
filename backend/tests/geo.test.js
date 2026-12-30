import assert from 'node:assert/strict';
import test from 'node:test';
import { formatPlaceRow, haversineKm, parseCoordinates, parseJsonArray } from '../src/utils/geo.js';

test('haversineKm computes expected distance between Bengaluru landmarks', () => {
  const dist = haversineKm(12.9716, 77.5946, 12.9784, 77.6408);
  assert.ok(dist > 4.5 && dist < 5.5, `Expected ~5 km, got ${dist}`);
});

test('parseCoordinates validates bounds and rejects invalid values', () => {
  assert.deepEqual(parseCoordinates('12.9716', '77.5946'), { lat: 12.9716, lng: 77.5946 });
  assert.equal(parseCoordinates('95', '77.5'), null);
  assert.equal(parseCoordinates('abc', '77.5'), null);
});

test('parseJsonArray safely parses stringified JSON arrays', () => {
  assert.deepEqual(parseJsonArray('["wifi","quiet"]'), ['wifi', 'quiet']);
  assert.deepEqual(parseJsonArray(['cafe']), ['cafe']);
  assert.deepEqual(parseJsonArray('invalid-json'), []);
});

test('formatPlaceRow normalizes numeric and JSON fields', () => {
  const formatted = formatPlaceRow({
    id: 1,
    name: 'Test Cafe',
    category: 'cafe',
    latitude: '12.9784',
    longitude: '77.6408',
    rating: '4.65',
    review_count: 100,
    price_level: 2,
    tags: '["coffee","wifi"]',
    amenities: '["Wi-Fi"]',
    distance_km: 1.2345,
    is_favorite: 1,
  });

  assert.equal(formatted.latitude, 12.9784);
  assert.equal(formatted.distance_km, 1.23);
  assert.equal(formatted.is_favorite, true);
  assert.deepEqual(formatted.tags, ['coffee', 'wifi']);
});
