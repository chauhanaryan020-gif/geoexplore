const EARTH_RADIUS_KM = 6371;

export function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

export function parseCoordinates(latInput, lngInput) {
  const lat = Number(latInput);
  const lng = Number(lngInput);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function formatPlaceRow(row) {
  return {
    id: row.id,
    external_osm_id: row.external_osm_id || null,
    name: row.name,
    category: row.category,
    subcategory: row.subcategory || null,
    description: row.description || '',
    address: row.address || '',
    city: row.city || '',
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    rating: Number(row.rating ?? 4.0),
    review_count: Number(row.review_count ?? 0),
    price_level: Number(row.price_level ?? 2),
    tags: parseJsonArray(row.tags),
    amenities: parseJsonArray(row.amenities),
    opening_hours: row.opening_hours || null,
    best_time: row.best_time || 'any',
    image_url: row.image_url || null,
    distance_km: row.distance_km !== undefined ? Number(Number(row.distance_km).toFixed(2)) : undefined,
    is_favorite: Boolean(row.is_favorite),
  };
}
