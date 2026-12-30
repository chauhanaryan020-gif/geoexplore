import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFallbackAiSuggestions,
  buildFallbackRecommendations,
  parseQueryIntent,
} from '../src/utils/recommenderFallback.js';

const samplePlaces = [
  {
    id: 25,
    name: 'The Oberoi Bengaluru',
    category: 'hotel',
    subcategory: 'Luxury Garden Hotel',
    description: 'Garden hotel with wifi and quiet suites.',
    rating: 4.81,
    review_count: 1450,
    price_level: 4,
    tags: ['hotel', 'luxury', 'quiet', 'wifi'],
    amenities: ['Wi-Fi', 'Pool'],
    best_time: 'any',
    distance_km: 1.2,
  },
  {
    id: 27,
    name: "St. Martha's Hospital",
    category: 'hospital',
    subcategory: 'Multi-Specialty Hospital',
    description: '24/7 emergency healthcare hospital.',
    rating: 4.35,
    review_count: 620,
    price_level: 2,
    tags: ['hospital', 'emergency', '24x7'],
    amenities: ['24/7 Emergency'],
    best_time: 'any',
    distance_km: 0.9,
  },
];

test('parseQueryIntent detects hotel, hospital, vibes, and distance', () => {
  const intent = parseQueryIntent('quiet hotel or hospital with wifi under 3 km');
  assert.deepEqual(intent.detected_categories.sort(), ['hospital', 'hotel']);
  assert.ok(intent.detected_vibes.includes('quiet'));
  assert.ok(intent.detected_vibes.includes('wifi'));
  assert.equal(intent.requested_radius_km, 3);
});

test('buildFallbackRecommendations scores and returns places with node engine tag', () => {
  const result = buildFallbackRecommendations({
    places: samplePlaces,
    radiusKm: 5,
    limit: 5,
    timeOfDay: 'morning',
    userProfile: {
      preferred_categories: ['hotel'],
      preferred_vibes: ['quiet', 'wifi'],
      favorite_place_ids: [25],
    },
  });

  assert.equal(result.engine, 'node-hybrid-fallback');
  assert.equal(result.recommendations.length, 2);
  assert.equal(result.recommendations[0].place.id, 25);
});

test('buildFallbackAiSuggestions matches hospital query', () => {
  const result = buildFallbackAiSuggestions({
    query: 'emergency hospital under 2 km',
    places: samplePlaces,
    radiusKm: 8,
    limit: 5,
    userProfile: {},
  });

  assert.equal(result.engine, 'node-hybrid-fallback');
  assert.equal(result.suggestions[0].place.category, 'hospital');
  assert.match(result.summary, /St\. Martha's Hospital/);
});
