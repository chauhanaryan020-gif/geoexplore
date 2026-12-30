import axios from 'axios';
import pool from '../config/db.js';
import { formatPlaceRow, parseCoordinates, parseJsonArray } from '../utils/geo.js';
import {
  buildFallbackAiSuggestions,
  buildFallbackRecommendations,
} from '../utils/recommenderFallback.js';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

function isAiServiceUnavailable(err) {
  return ['ECONNREFUSED', 'ECONNABORTED', 'ENOTFOUND', 'ETIMEDOUT'].includes(err?.code);
}

async function loadCandidatePlaces(lat, lng, radiusKm) {
  // Fetch wider radius (at least 1.5x or 25km) so AI intent overrides like "within 15 km" work smoothly
  const fetchRadius = Math.min(100, Math.max(radiusKm * 1.5, 25));
  const [rows] = await pool.query(
    `SELECT p.*, 0 AS is_favorite,
      (
        6371 * ACOS(
          LEAST(1.0, GREATEST(-1.0,
            COS(RADIANS(?)) * COS(RADIANS(p.latitude)) *
            COS(RADIANS(p.longitude) - RADIANS(?)) +
            SIN(RADIANS(?)) * SIN(RADIANS(p.latitude))
          ))
        )
      ) AS distance_km
     FROM places p
     HAVING distance_km <= ?
     ORDER BY distance_km ASC
     LIMIT 200`,
    [lat, lng, lat, fetchRadius]
  );
  return rows.map(formatPlaceRow);
}

async function loadUserProfile(userId) {
  if (!userId) {
    return {
      user_id: null,
      preferred_categories: [],
      preferred_vibes: [],
      preferred_price_level: null,
      favorite_place_ids: [],
    };
  }

  const [users] = await pool.query(
    'SELECT id, preferred_categories, preferred_vibes, preferred_price_level FROM users WHERE id = ?',
    [userId]
  );
  const [favs] = await pool.query('SELECT place_id FROM user_favorites WHERE user_id = ?', [userId]);

  if (users.length === 0) {
    return {
      user_id: userId,
      preferred_categories: [],
      preferred_vibes: [],
      preferred_price_level: null,
      favorite_place_ids: favs.map((f) => f.place_id),
    };
  }

  const user = users[0];
  return {
    user_id: user.id,
    preferred_categories: parseJsonArray(user.preferred_categories),
    preferred_vibes: parseJsonArray(user.preferred_vibes),
    preferred_price_level: user.preferred_price_level ? Number(user.preferred_price_level) : null,
    favorite_place_ids: favs.map((f) => f.place_id),
  };
}

function attachFavoriteFlag(items, favoriteIds) {
  if (!Array.isArray(items)) return items;
  const favSet = new Set(favoriteIds || []);
  return items.map((item) => ({
    ...item,
    place: item.place ? { ...item.place, is_favorite: favSet.has(item.place.id) } : item.place,
  }));
}

export async function getRecommendations(req, res, next) {
  try {
    const coords = parseCoordinates(req.query.lat ?? 12.9716, req.query.lng ?? 77.5946);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const radiusKm = Math.min(100, Math.max(0.5, Number(req.query.radius ?? 10)));
    const limit = Math.min(30, Math.max(1, Number(req.query.limit ?? 8)));
    const timeOfDay = req.query.time_of_day ? String(req.query.time_of_day) : null;

    const [places, userProfile] = await Promise.all([
      loadCandidatePlaces(coords.lat, coords.lng, radiusKm),
      loadUserProfile(req.user?.id),
    ]);

    let data;
    try {
      const aiResponse = await axios.post(
        `${AI_SERVICE_URL}/recommend`,
        {
          latitude: coords.lat,
          longitude: coords.lng,
          radius_km: radiusKm,
          limit,
          time_of_day: timeOfDay,
          user_profile: userProfile,
          places,
        },
        { timeout: 2500 }
      );
      data = aiResponse.data || {};
    } catch (err) {
      if (!isAiServiceUnavailable(err)) throw err;
      data = buildFallbackRecommendations({
        places,
        radiusKm,
        limit,
        timeOfDay,
        userProfile,
      });
    }

    data.recommendations = attachFavoriteFlag(data.recommendations, userProfile.favorite_place_ids);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

export async function getAiSuggestions(req, res, next) {
  try {
    const { query, lat = 12.9716, lng = 77.5946, radius = 10, limit = 6, time_of_day = null } = req.body;
    if (!query || String(query).trim().length < 2) {
      return res.status(400).json({ error: 'Please enter a natural-language query (at least 2 characters).' });
    }

    const coords = parseCoordinates(lat, lng);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const radiusKm = Math.min(100, Math.max(0.5, Number(radius)));
    const [places, userProfile] = await Promise.all([
      loadCandidatePlaces(coords.lat, coords.lng, radiusKm),
      loadUserProfile(req.user?.id),
    ]);

    // Log search query to MySQL search_history asynchronously
    pool
      .query(
        'INSERT INTO search_history (user_id, query_text, latitude, longitude, radius_km) VALUES (?, ?, ?, ?, ?)',
        [req.user?.id || null, String(query).trim().slice(0, 255), coords.lat, coords.lng, radiusKm]
      )
      .catch(() => {});

    let data;
    try {
      const aiResponse = await axios.post(
        `${AI_SERVICE_URL}/ai-suggest`,
        {
          query: String(query).trim(),
          latitude: coords.lat,
          longitude: coords.lng,
          radius_km: radiusKm,
          limit: Math.min(20, Math.max(1, Number(limit))),
          time_of_day,
          user_profile: userProfile,
          places,
        },
        { timeout: 3000 }
      );
      data = aiResponse.data || {};
    } catch (err) {
      if (!isAiServiceUnavailable(err)) throw err;
      data = buildFallbackAiSuggestions({
        query: String(query).trim(),
        places,
        radiusKm,
        limit: Math.min(20, Math.max(1, Number(limit))),
        timeOfDay: time_of_day,
        userProfile,
      });
    }

    data.suggestions = attachFavoriteFlag(data.suggestions, userProfile.favorite_place_ids);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}
