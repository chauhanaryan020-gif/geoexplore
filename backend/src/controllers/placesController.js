import axios from 'axios';
import pool from '../config/db.js';
import { formatPlaceRow, parseCoordinates } from '../utils/geo.js';

const DEFAULT_LAT = 12.9716;
const DEFAULT_LNG = 77.5946;

function mapOsmElementToPlace(el) {
  const tags = el.tags || {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (!tags.name || lat === undefined || lon === undefined) return null;

  let category = 'landmark';
  let subcategory = 'Local Spot';
  if (tags.amenity === 'cafe') {
    category = 'cafe';
    subcategory = 'Cafe';
  } else if (tags.amenity === 'hospital' || tags.amenity === 'clinic' || tags.healthcare === 'hospital') {
    category = 'hospital';
    subcategory = 'Hospital & Healthcare';
  } else if (
    tags.tourism === 'hotel' ||
    tags.tourism === 'hostel' ||
    tags.tourism === 'guest_house' ||
    tags.amenity === 'hotel'
  ) {
    category = 'hotel';
    subcategory = 'Hotel & Stay';
  } else if (tags.leisure === 'park' || tags.leisure === 'garden') {
    category = 'park';
    subcategory = 'Park & Green Space';
  } else if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food') {
    category = 'restaurant';
    subcategory = tags.cuisine ? `${tags.cuisine} Dining` : 'Restaurant';
  } else if (tags.tourism === 'museum' || tags.tourism === 'gallery') {
    category = 'museum';
    subcategory = 'Museum & Gallery';
  } else if (tags.amenity === 'coworking_space' || tags.amenity === 'library') {
    category = 'workspace';
    subcategory = 'Study & Work Space';
  } else if (tags.amenity === 'bar' || tags.amenity === 'pub') {
    category = 'nightlife';
    subcategory = 'Pub & Nightlife';
  } else if (tags.shop) {
    category = 'shopping';
    subcategory = tags.shop;
  }

  const placeTags = [category];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') placeTags.push('wifi');
  if (tags.outdoor_seating === 'yes') placeTags.push('outdoor');
  if (tags.cuisine) placeTags.push(String(tags.cuisine).split(';')[0].trim().toLowerCase());

  const amenities = [];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') amenities.push('Wi-Fi');
  if (tags.outdoor_seating === 'yes') amenities.push('Outdoor Seating');
  if (tags.wheelchair === 'yes') amenities.push('Wheelchair Accessible');

  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const address = street || tags['addr:full'] || tags['addr:suburb'] || 'OpenStreetMap Verified Location';
  const city = tags['addr:city'] || tags['addr:town'] || tags['addr:state'] || 'Nearby';

  return {
    external_osm_id: `${el.type}_${el.id}`,
    name: String(tags.name).slice(0, 180),
    category,
    subcategory: String(subcategory).slice(0, 64),
    description: tags.description || `${tags.name} — discovered via OpenStreetMap in ${city}.`,
    address: String(address).slice(0, 255),
    city: String(city).slice(0, 100),
    latitude: Number(lat),
    longitude: Number(lon),
    rating: 4.3,
    review_count: 18,
    price_level: category === 'park' || category === 'landmark' ? 1 : 2,
    tags: placeTags,
    amenities,
    opening_hours: tags.opening_hours ? String(tags.opening_hours).slice(0, 120) : '09:00 - 21:00',
    best_time: category === 'nightlife' ? 'night' : category === 'park' ? 'morning' : 'any',
  };
}

export async function getCategories(_req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT category, COUNT(*) AS count FROM places GROUP BY category ORDER BY count DESC'
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
}

export async function getNearbyPlaces(req, res, next) {
  try {
    const coords = parseCoordinates(req.query.lat ?? DEFAULT_LAT, req.query.lng ?? DEFAULT_LNG);
    if (!coords) {
      return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
    }

    const rawRadius = Number(req.query.radius ?? 10);
    const rawLimit = Number(req.query.limit ?? 40);
    const radius = Math.min(100, Math.max(0.2, Number.isFinite(rawRadius) ? rawRadius : 10));
    const limit = Math.min(100, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 40));
    const category = req.query.category ? String(req.query.category).trim().toLowerCase() : null;
    const search = req.query.q ? String(req.query.q).trim() : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const sort = String(req.query.sort || 'distance');

    const whereClauses = ['1 = 1'];
    const params = [coords.lat, coords.lng, coords.lat];
    const userId = req.user?.id || null;

    let favSelect = '0 AS is_favorite';
    let favJoin = '';
    if (userId) {
      favSelect = 'IF(uf.id IS NOT NULL, 1, 0) AS is_favorite';
      favJoin = 'LEFT JOIN user_favorites uf ON uf.place_id = p.id AND uf.user_id = ?';
      params.push(userId);
    }

    if (category && category !== 'all') {
      whereClauses.push('p.category = ?');
      params.push(category);
    }

    if (maxPrice && Number.isInteger(maxPrice)) {
      whereClauses.push('p.price_level <= ?');
      params.push(maxPrice);
    }

    if (search) {
      whereClauses.push('(p.name LIKE ? OR p.description LIKE ? OR p.address LIKE ? OR p.category LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    let orderBy = 'distance_km ASC';
    if (sort === 'rating') orderBy = 'p.rating DESC, distance_km ASC';
    if (sort === 'popular') orderBy = 'p.review_count DESC, p.rating DESC';

    params.push(radius, limit);

    const sql = `
      SELECT
        p.*,
        ${favSelect},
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
      ${favJoin}
      WHERE ${whereClauses.join(' AND ')}
      HAVING distance_km <= ?
      ORDER BY ${orderBy}
      LIMIT ?
    `;

    const [rows] = await pool.query(sql, params);
    return res.json({
      center: coords,
      radius_km: radius,
      count: rows.length,
      places: rows.map(formatPlaceRow),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPlaceById(req, res, next) {
  try {
    const placeId = Number(req.params.id);
    if (!Number.isInteger(placeId) || placeId <= 0) {
      return res.status(400).json({ error: 'Invalid place ID.' });
    }

    const userId = req.user?.id || null;
    const [placeRows] = await pool.query(
      userId
        ? `SELECT p.*, IF(uf.id IS NOT NULL, 1, 0) AS is_favorite
           FROM places p
           LEFT JOIN user_favorites uf ON uf.place_id = p.id AND uf.user_id = ?
           WHERE p.id = ?`
        : 'SELECT p.*, 0 AS is_favorite FROM places p WHERE p.id = ?',
      userId ? [userId, placeId] : [placeId]
    );

    if (placeRows.length === 0) {
      return res.status(404).json({ error: 'Place not found.' });
    }

    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.vibe_tag, r.created_at, u.name AS author_name
       FROM reviews r
       INNER JOIN users u ON u.id = r.user_id
       WHERE r.place_id = ?
       ORDER BY r.created_at DESC
       LIMIT 30`,
      [placeId]
    );

    return res.json({
      place: formatPlaceRow(placeRows[0]),
      reviews,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createPlace(req, res, next) {
  try {
    const {
      name,
      category,
      subcategory = null,
      description,
      address,
      city = 'Bengaluru',
      latitude,
      longitude,
      price_level = 2,
      tags = [],
      amenities = [],
      opening_hours = '09:00 - 21:00',
      best_time = 'any',
      image_url = null,
    } = req.body;

    const coords = parseCoordinates(latitude, longitude);
    if (!name || !category || !description || !address || !coords) {
      return res.status(400).json({
        error: 'name, category, description, address, latitude, and longitude are required.',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO places
       (name, category, subcategory, description, address, city, latitude, longitude, price_level, tags, amenities, opening_hours, best_time, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        String(category).trim().toLowerCase(),
        subcategory,
        String(description).trim(),
        String(address).trim(),
        String(city).trim(),
        coords.lat,
        coords.lng,
        Number(price_level) || 2,
        JSON.stringify(Array.isArray(tags) ? tags : []),
        JSON.stringify(Array.isArray(amenities) ? amenities : []),
        opening_hours,
        best_time,
        image_url,
      ]
    );

    const [rows] = await pool.query('SELECT *, 0 AS is_favorite FROM places WHERE id = ?', [result.insertId]);
    return res.status(201).json({ place: formatPlaceRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

export async function addReview(req, res, next) {
  const placeId = Number(req.params.id);
  const { rating, comment, vibe_tag = null } = req.body;
  const numericRating = Number(rating);

  if (!Number.isInteger(placeId) || placeId <= 0) {
    return res.status(400).json({ error: 'Invalid place ID.' });
  }
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5 || !comment?.trim()) {
    return res.status(400).json({ error: 'Rating (1-5) and comment are required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [places] = await conn.query('SELECT id, rating, review_count FROM places WHERE id = ? FOR UPDATE', [placeId]);
    if (places.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Place not found.' });
    }

    await conn.query(
      'INSERT INTO reviews (place_id, user_id, rating, comment, vibe_tag) VALUES (?, ?, ?, ?, ?)',
      [placeId, req.user.id, numericRating, comment.trim(), vibe_tag]
    );

    const current = places[0];
    const currentCount = Number(current.review_count || 0);
    const currentAvg = Number(current.rating || 4.0);
    const newCount = currentCount + 1;
    const newAvg = Number(((currentAvg * currentCount + numericRating) / newCount).toFixed(2));

    await conn.query('UPDATE places SET rating = ?, review_count = ? WHERE id = ?', [
      newAvg,
      newCount,
      placeId,
    ]);

    await conn.commit();
    return res.status(201).json({
      message: 'Review added',
      rating: newAvg,
      review_count: newCount,
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
}

export async function importOsmPlaces(req, res, next) {
  try {
    const coords = parseCoordinates(req.body.lat, req.body.lng);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lng are required.' });
    }

    const rawRadiusKm = Number(req.body.radius_km || 3);
    const radiusMeters = Math.min(8000, Math.max(500, (Number.isFinite(rawRadiusKm) ? rawRadiusKm : 3) * 1000));
    const apiKey = process.env.GEOAPIFY_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEOAPIFY_API_KEY is missing in backend/.env' });
    }

    const categories =
      'catering.restaurant,catering.cafe,accommodation.hotel,healthcare.hospital,leisure.park,tourism.attraction';
    const geoapifyUrl = `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${coords.lng},${coords.lat},${radiusMeters}&limit=60&apiKey=${apiKey}`;

    const response = await axios.get(geoapifyUrl, { timeout: 15000 });
    const features = response.data?.features || [];

    const mapped = features
      .map((f) => {
        const p = f.properties || {};
        const lat = Number(p.lat ?? f.geometry?.coordinates?.[1]);
        const lon = Number(p.lon ?? f.geometry?.coordinates?.[0]);
        if (!p.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;

        const cats = (p.categories || []).join(' ').toLowerCase();
        let category = 'landmark';
        let subcategory = 'Local Spot';
        if (cats.includes('hotel') || cats.includes('accommodation')) {
          category = 'hotel';
          subcategory = 'Hotel & Stay';
        } else if (cats.includes('hospital') || cats.includes('healthcare')) {
          category = 'hospital';
          subcategory = 'Hospital & Healthcare';
        } else if (cats.includes('cafe')) {
          category = 'cafe';
          subcategory = 'Cafe';
        } else if (cats.includes('restaurant') || cats.includes('catering')) {
          category = 'restaurant';
          subcategory = 'Restaurant';
        } else if (cats.includes('park') || cats.includes('leisure')) {
          category = 'park';
          subcategory = 'Park & Green Space';
        }

        const placeIdKey = p.place_id
          ? `geoapify_${String(p.place_id).slice(0, 54)}`
          : `geoapify_${lat.toFixed(5)}_${lon.toFixed(5)}`;

        const address =
          p.address_line2 ||
          p.formatted ||
          [p.housenumber, p.street, p.suburb].filter(Boolean).join(', ') ||
          `${p.name} (${lat.toFixed(4)}, ${lon.toFixed(4)})`;

        return {
          external_osm_id: placeIdKey,
          name: String(p.name).slice(0, 180),
          category,
          subcategory: String(subcategory).slice(0, 64),
          description: `${p.name}${p.formatted ? ' — ' + p.formatted : ''}`,
          address: String(address).slice(0, 255),
          city: String(p.city || p.town || p.county || p.state || 'Nearby Area').slice(0, 100),
          latitude: lat,
          longitude: lon,
          rating: 4.2,
          review_count: 12,
          price_level: category === 'park' || category === 'landmark' ? 1 : 2,
          tags: [category, 'geoapify'],
          amenities: [],
          opening_hours: p.opening_hours ? String(p.opening_hours).slice(0, 120) : '09:00 - 21:00',
          best_time: category === 'park' ? 'morning' : 'any',
        };
      })
      .filter(Boolean);

    let importedCount = 0;
    for (const item of mapped) {
      await pool.query(
        `INSERT INTO places
         (external_osm_id, name, category, subcategory, description, address, city, latitude, longitude, rating, review_count, price_level, tags, amenities, opening_hours, best_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           address = VALUES(address),
           city = VALUES(city),
           tags = VALUES(tags)`,
        [
          item.external_osm_id,
          item.name,
          item.category,
          item.subcategory,
          item.description,
          item.address,
          item.city,
          item.latitude,
          item.longitude,
          item.rating,
          item.review_count,
          item.price_level,
          JSON.stringify(item.tags),
          JSON.stringify(item.amenities),
          item.opening_hours,
          item.best_time,
        ]
      );
      importedCount += 1;
    }

    return res.json({
      imported: importedCount,
      center: coords,
      message: `Synced ${importedCount} nearby places into MySQL.`,
    });
  } catch (err) {
    if (err.code === 'ECONNABORTED' || err.response?.status >= 500) {
      return res.status(502).json({ error: 'Places provider API timed out. Try again shortly.' });
    }
    return next(err);
  }
}

export async function reverseGeocode(req, res) {
  const coords = parseCoordinates(req.query.lat, req.query.lng);
  if (!coords) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
  }

  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (apiKey) {
    try {
      const { data } = await axios.get('https://api.geoapify.com/v1/geocode/reverse', {
        params: { lat: coords.lat, lon: coords.lng, apiKey },
        timeout: 5000,
      });
      const prop = data?.features?.[0]?.properties;
      if (prop) {
        const area = prop.suburb || prop.neighbourhood || prop.street || prop.district;
        const city = prop.city || prop.town || prop.state_district || prop.state || '';
        const label = [area, city].filter(Boolean).join(', ') || prop.formatted;
        if (label) {
          return res.json({
            lat: coords.lat,
            lng: coords.lng,
            label: String(label).slice(0, 120),
            city: city || null,
            address: prop.formatted || null,
            source: 'geoapify',
          });
        }
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  try {
    const { data } = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: {
        format: 'jsonv2',
        lat: coords.lat,
        lon: coords.lng,
        zoom: 16,
      },
      headers: {
        'User-Agent': 'GeoExplore/1.0 (local-dev)',
        'Accept-Language': 'en',
      },
      timeout: 5000,
    });

    const addr = data?.address || {};
    const area = addr.neighbourhood || addr.suburb || addr.road || addr.village || addr.town;
    const city = addr.city || addr.town || addr.state_district || addr.state || '';
    const label = [area, city].filter(Boolean).join(', ') || data?.display_name || `GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;

    return res.json({
      lat: coords.lat,
      lng: coords.lng,
      label: String(label).slice(0, 120),
      city: city || null,
      address: data?.display_name || null,
      source: 'nominatim',
    });
  } catch {
    return res.json({
      lat: coords.lat,
      lng: coords.lng,
      label: `Live GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
      city: null,
      address: null,
      source: 'coordinates-fallback',
    });
  }
}

export async function getFallbackLocation(_req, res) {
  try {
    const { data } = await axios.get('http://ip-api.com/json/?fields=status,city,regionName,country,lat,lon', {
      timeout: 3500,
    });
    if (data?.status === 'success' && Number.isFinite(data.lat) && Number.isFinite(data.lon)) {
      const label = [data.city, data.regionName].filter(Boolean).join(', ') || 'Approximate Network Location';
      return res.json({
        lat: Number(data.lat.toFixed(6)),
        lng: Number(data.lon.toFixed(6)),
        label,
        source: 'ip-geolocation',
      });
    }
  } catch {
    // Fall back to Demo Hub if offline or rate-limited
  }

  return res.json({
    lat: DEFAULT_LAT,
    lng: DEFAULT_LNG,
    label: 'Bengaluru Central (Demo Hub)',
    source: 'demo-hub',
  });
}
