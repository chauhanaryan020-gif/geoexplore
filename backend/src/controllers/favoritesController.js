import pool from '../config/db.js';
import { formatPlaceRow, parseCoordinates } from '../utils/geo.js';

function parsePlaceId(rawId) {
  const placeId = Number(rawId);
  return Number.isInteger(placeId) && placeId > 0 ? placeId : null;
}

async function ensurePlaceExists(placeId) {
  const [placeRows] = await pool.query('SELECT id FROM places WHERE id = ?', [placeId]);
  return placeRows.length > 0;
}

export async function getFavorites(req, res, next) {
  try {
    const hasCoords = req.query.lat !== undefined && req.query.lng !== undefined;
    const coords = hasCoords ? parseCoordinates(req.query.lat, req.query.lng) : null;
    if (hasCoords && !coords) {
      return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
    }

    const category = req.query.category ? String(req.query.category).trim().toLowerCase() : null;
    const search = req.query.q ? String(req.query.q).trim() : null;
    const sort = String(req.query.sort || 'recent');

    const params = [];
    let distanceSelect = '';
    if (coords) {
      distanceSelect = `,
        (
          6371 * ACOS(
            LEAST(1.0, GREATEST(-1.0,
              COS(RADIANS(?)) * COS(RADIANS(p.latitude)) *
              COS(RADIANS(p.longitude) - RADIANS(?)) +
              SIN(RADIANS(?)) * SIN(RADIANS(p.latitude))
            ))
          )
        ) AS distance_km`;
      params.push(coords.lat, coords.lng, coords.lat);
    }

    const whereClauses = ['uf.user_id = ?'];
    params.push(req.user.id);

    if (category && category !== 'all') {
      whereClauses.push('p.category = ?');
      params.push(category);
    }

    if (search) {
      whereClauses.push('(p.name LIKE ? OR p.description LIKE ? OR p.address LIKE ? OR p.category LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    let orderBy = 'uf.created_at DESC';
    if (sort === 'rating') orderBy = 'p.rating DESC, uf.created_at DESC';
    if (sort === 'distance' && coords) orderBy = 'distance_km ASC, uf.created_at DESC';

    const [rows] = await pool.query(
      `SELECT p.*, 1 AS is_favorite, uf.created_at AS saved_at${distanceSelect}
       FROM user_favorites uf
       INNER JOIN places p ON p.id = uf.place_id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY ${orderBy}`,
      params
    );

    return res.json({
      count: rows.length,
      favorites: rows.map((row) => ({
        ...formatPlaceRow(row),
        saved_at: row.saved_at || null,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function addFavorite(req, res, next) {
  try {
    const placeId = parsePlaceId(req.params.placeId ?? req.body?.place_id);
    if (!placeId) {
      return res.status(400).json({ error: 'Invalid place id.' });
    }

    if (!(await ensurePlaceExists(placeId))) {
      return res.status(404).json({ error: 'Place not found.' });
    }

    await pool.query(
      'INSERT IGNORE INTO user_favorites (user_id, place_id) VALUES (?, ?)',
      [req.user.id, placeId]
    );

    return res.status(201).json({ place_id: placeId, is_favorite: true });
  } catch (err) {
    return next(err);
  }
}

export async function removeFavorite(req, res, next) {
  try {
    const placeId = parsePlaceId(req.params.placeId);
    if (!placeId) {
      return res.status(400).json({ error: 'Invalid place id.' });
    }

    await pool.query('DELETE FROM user_favorites WHERE user_id = ? AND place_id = ?', [
      req.user.id,
      placeId,
    ]);

    return res.json({ place_id: placeId, is_favorite: false });
  } catch (err) {
    return next(err);
  }
}

export async function toggleFavorite(req, res, next) {
  try {
    const placeId = parsePlaceId(req.params.placeId);
    if (!placeId) {
      return res.status(400).json({ error: 'Invalid place id.' });
    }

    if (!(await ensurePlaceExists(placeId))) {
      return res.status(404).json({ error: 'Place not found.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM user_favorites WHERE user_id = ? AND place_id = ?',
      [req.user.id, placeId]
    );

    let isFavorite = false;
    if (existing.length > 0) {
      await pool.query('DELETE FROM user_favorites WHERE id = ?', [existing[0].id]);
      isFavorite = false;
    } else {
      await pool.query('INSERT INTO user_favorites (user_id, place_id) VALUES (?, ?)', [
        req.user.id,
        placeId,
      ]);
      isFavorite = true;
    }

    return res.json({ place_id: placeId, is_favorite: isFavorite });
  } catch (err) {
    return next(err);
  }
}
