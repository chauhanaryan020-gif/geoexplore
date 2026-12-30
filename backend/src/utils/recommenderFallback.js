const CATEGORY_KEYWORDS = {
  hotel: ['hotel', 'stay', 'resort', 'lodge', 'room', 'accommodation', 'hostel'],
  hospital: ['hospital', 'clinic', 'doctor', 'medical', 'emergency', 'pharmacy', 'health'],
  restaurant: ['restaurant', 'food', 'eat', 'dinner', 'lunch', 'breakfast', 'dosa', 'dining'],
  cafe: ['cafe', 'coffee', 'espresso', 'latte', 'bakery', 'tea', 'brunch'],
  park: ['park', 'garden', 'lake', 'nature', 'walk', 'walking', 'jog', 'jogging'],
  museum: ['museum', 'gallery', 'exhibit', 'art', 'science', 'history', 'music'],
  workspace: ['workspace', 'coworking', 'work', 'study', 'laptop', 'focus'],
  landmark: ['landmark', 'heritage', 'palace', 'monument', 'iconic', 'architecture'],
  nightlife: ['nightlife', 'bar', 'pub', 'brewery', 'beer', 'cocktail', 'rooftop'],
  shopping: ['shopping', 'bookstore', 'books', 'mall', 'piazza', 'shop'],
};

const VIBE_KEYWORDS = [
  'quiet',
  'peaceful',
  'wifi',
  'wi-fi',
  'scenic',
  'romantic',
  'cozy',
  'lively',
  'sunset',
  'rooftop',
  'outdoor',
  'courtyard',
  'study',
  'budget-friendly',
  'luxury',
  'emergency',
  '24x7',
];

export function inferTimeOfDay(explicit) {
  if (explicit && ['morning', 'afternoon', 'evening', 'night'].includes(explicit)) {
    return explicit;
  }
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function parseQueryIntent(query) {
  const lowered = String(query || '').toLowerCase();
  const detectedCategories = [];
  for (const [cat, terms] of Object.entries(CATEGORY_KEYWORDS)) {
    if (terms.some((term) => new RegExp(`\\b${term}\\b`, 'i').test(lowered))) {
      detectedCategories.push(cat);
    }
  }

  const detectedVibes = [];
  for (const vibe of VIBE_KEYWORDS) {
    const normalized = vibe.replace('-', ' ');
    if (lowered.includes(vibe) || lowered.includes(normalized)) {
      detectedVibes.push(vibe === 'wi-fi' ? 'wifi' : vibe);
    }
  }

  let maxPriceLevel = null;
  if (/\b(cheap|budget|affordable|free|inexpensive)\b/i.test(lowered)) {
    maxPriceLevel = 2;
  } else if (/\b(luxury|upscale|fine dining|high end|high-end)\b/i.test(lowered)) {
    maxPriceLevel = 4;
  }

  let requestedRadiusKm = null;
  const distMatch = lowered.match(/(?:within|under|below|near|<)\s*(\d+(?:\.\d+)?)\s*(?:km|kilometers?)/i);
  if (distMatch) {
    requestedRadiusKm = Math.max(0.5, Math.min(100, Number(distMatch[1])));
  }

  let requestedTime = null;
  if (/\b(morning|sunrise|breakfast)\b/i.test(lowered)) requestedTime = 'morning';
  else if (/\b(afternoon|lunch)\b/i.test(lowered)) requestedTime = 'afternoon';
  else if (/\b(evening|sunset)\b/i.test(lowered)) requestedTime = 'evening';
  else if (/\b(night|late night|midnight)\b/i.test(lowered)) requestedTime = 'night';

  return {
    detected_categories: [...new Set(detectedCategories)],
    detected_vibes: [...new Set(detectedVibes)],
    max_price_level: maxPriceLevel,
    requested_radius_km: requestedRadiusKm,
    requested_time: requestedTime,
  };
}

function bayesianRating(rating, reviewCount, prior = 4.2, m = 50) {
  return (reviewCount * rating + m * prior) / (reviewCount + m);
}

function placeText(place) {
  return [
    place.name,
    place.category,
    place.subcategory || '',
    place.description || '',
    ...(place.tags || []),
    ...(place.amenities || []),
    place.best_time || '',
  ]
    .join(' ')
    .toLowerCase();
}

function scorePlace(place, { radiusKm, timeOfDay, userProfile, queryTokens = [], intent = null }) {
  const distanceKm = Number(place.distance_km ?? 0);
  if (distanceKm > radiusKm) return null;

  if (intent?.max_price_level && Number(place.price_level || 2) > intent.max_price_level) {
    return null;
  }

  const reasons = [];
  const proximityScore = 1 / (1 + distanceKm / 4);
  const ratingScore = Math.min(1, bayesianRating(Number(place.rating || 4.0), Number(place.review_count || 0)) / 5);

  let categoryScore = 0.25;
  if (intent?.detected_categories?.length) {
    if (intent.detected_categories.includes(place.category)) {
      categoryScore = 1.0;
      reasons.push(`Matches ${place.category}`);
    } else {
      categoryScore = 0.1;
    }
  } else if (userProfile?.preferred_categories?.includes(place.category)) {
    categoryScore = 0.95;
    reasons.push(`Matches your ${place.category} preference`);
  }

  const doc = placeText(place);
  const vibePool = intent?.detected_vibes?.length
    ? intent.detected_vibes
    : userProfile?.preferred_vibes || [];
  let vibeScore = 0.2;
  if (vibePool.length > 0) {
    const matchedVibes = vibePool.filter((v) => doc.includes(v.replace('-', ' ')) || doc.includes(v));
    vibeScore = matchedVibes.length / vibePool.length;
    if (matchedVibes.length > 0) {
      reasons.push(`Vibe: ${matchedVibes.slice(0, 2).join(', ')}`);
    }
  }

  let queryScore = 0.2;
  if (queryTokens.length > 0) {
    const hits = queryTokens.filter((tok) => doc.includes(tok));
    queryScore = hits.length / queryTokens.length;
  }

  let timeScore = 0.5;
  if (place.best_time === timeOfDay) {
    timeScore = 1.0;
    reasons.push(`Great for ${timeOfDay}`);
  } else if (place.best_time === 'any') {
    timeScore = 0.75;
  }

  const favBonus = userProfile?.favorite_place_ids?.includes(place.id) ? 0.08 : 0;
  if (distanceKm <= 2.0) {
    reasons.push(`${distanceKm.toFixed(1)} km away`);
  }

  const totalScore = queryTokens.length > 0
    ? 0.30 * categoryScore + 0.25 * queryScore + 0.15 * vibeScore + 0.18 * proximityScore + 0.12 * ratingScore
    : 0.28 * categoryScore + 0.22 * proximityScore + 0.22 * ratingScore + 0.16 * vibeScore + 0.12 * timeScore + favBonus;

  const matchPercent = Math.max(52, Math.min(99, Math.round(totalScore * 100)));
  const aiNote = reasons.length > 0
    ? `${reasons.join(' · ')} (${distanceKm.toFixed(1)} km)`
    : `Rated ${Number(place.rating || 4).toFixed(1)}★ · ${distanceKm.toFixed(1)} km from your pin`;

  return {
    place,
    distance_km: Number(distanceKm.toFixed(2)),
    match_score: Number(totalScore.toFixed(4)),
    match_percent: matchPercent,
    reasons,
    ai_note: aiNote,
  };
}

export function buildFallbackRecommendations({ places, radiusKm, limit, timeOfDay, userProfile }) {
  const effectiveTime = inferTimeOfDay(timeOfDay);
  const scored = places
    .map((place) => scorePlace(place, { radiusKm, timeOfDay: effectiveTime, userProfile }))
    .filter(Boolean)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, limit);

  return {
    recommendations: scored,
    time_of_day: effectiveTime,
    engine: 'node-hybrid-fallback',
  };
}

export function buildFallbackAiSuggestions({ query, places, radiusKm, limit, timeOfDay, userProfile }) {
  const intent = parseQueryIntent(query);
  const effectiveRadius = intent.requested_radius_km ?? radiusKm;
  const effectiveTime = inferTimeOfDay(intent.requested_time || timeOfDay);
  const queryTokens = String(query || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 3);

  const suggestions = places
    .map((place) =>
      scorePlace(place, {
        radiusKm: effectiveRadius,
        timeOfDay: effectiveTime,
        userProfile,
        queryTokens,
        intent,
      })
    )
    .filter(Boolean)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, limit);

  const summary = suggestions.length > 0
    ? `Found ${suggestions.length} matching places within ${effectiveRadius} km. Top pick: ${suggestions[0].place.name} (${suggestions[0].distance_km} km away).`
    : `No places matched "${query}" within ${effectiveRadius} km. Try widening the radius or importing OSM places.`;

  return {
    query,
    summary,
    parsed_intent: intent,
    suggestions,
    engine: 'node-hybrid-fallback',
  };
}
