import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { parseJsonArray } from '../utils/geo.js';

function normalizeWalkingIcon(value) {
  return value === 'woman' ? 'woman' : 'man';
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    preferred_categories: parseJsonArray(row.preferred_categories),
    preferred_vibes: parseJsonArray(row.preferred_vibes),
    preferred_price_level: Number(row.preferred_price_level ?? 2),
    default_radius_km: Number(row.default_radius_km ?? 5),
    walking_icon: normalizeWalkingIcon(row.walking_icon),
  };
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      preferred_categories = ['cafe', 'park', 'landmark'],
      preferred_vibes = ['scenic', 'quiet', 'wifi'],
      preferred_price_level = 2,
      default_radius_km = 6,
      walking_icon = 'man',
    } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password_hash, preferred_categories, preferred_vibes, preferred_price_level, default_radius_km, walking_icon)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        normalizedEmail,
        passwordHash,
        JSON.stringify(Array.isArray(preferred_categories) ? preferred_categories : []),
        JSON.stringify(Array.isArray(preferred_vibes) ? preferred_vibes : []),
        Number(preferred_price_level) || 2,
        Number(default_radius_km) || 6,
        normalizeWalkingIcon(walking_icon),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    const user = sanitizeUser(rows[0]);
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const row = rows[0];
    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = sanitizeUser(row);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

export async function updatePreferences(req, res, next) {
  try {
    const {
      preferred_categories,
      preferred_vibes,
      preferred_price_level,
      default_radius_km,
      walking_icon,
    } = req.body;

    const normalizedWalkingIcon =
      walking_icon === 'man' || walking_icon === 'woman' ? walking_icon : null;

    await pool.query(
      `UPDATE users
       SET preferred_categories = COALESCE(?, preferred_categories),
           preferred_vibes = COALESCE(?, preferred_vibes),
           preferred_price_level = COALESCE(?, preferred_price_level),
           default_radius_km = COALESCE(?, default_radius_km),
           walking_icon = COALESCE(?, walking_icon)
       WHERE id = ?`,
      [
        Array.isArray(preferred_categories) ? JSON.stringify(preferred_categories) : null,
        Array.isArray(preferred_vibes) ? JSON.stringify(preferred_vibes) : null,
        preferred_price_level !== undefined ? Number(preferred_price_level) : null,
        default_radius_km !== undefined ? Number(default_radius_km) : null,
        normalizedWalkingIcon,
        req.user.id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    return res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    return next(err);
  }
}
