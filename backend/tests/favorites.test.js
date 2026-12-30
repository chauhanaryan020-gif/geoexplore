import assert from 'node:assert/strict';
import test from 'node:test';
import pool from '../src/config/db.js';
import {
  addFavorite,
  getFavorites,
  removeFavorite,
  toggleFavorite,
} from '../src/controllers/favoritesController.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('getFavorites builds Haversine distance query and formats results', async (t) => {
  const originalQuery = pool.query.bind(pool);
  t.after(() => {
    pool.query = originalQuery;
  });

  let capturedSql = '';
  let capturedParams = [];
  pool.query = async (sql, params) => {
    capturedSql = sql;
    capturedParams = params;
    return [
      [
        {
          id: 5,
          name: 'Cubbon Park',
          category: 'park',
          latitude: '12.9763',
          longitude: '77.5929',
          rating: '4.82',
          review_count: 1890,
          price_level: 1,
          tags: '["nature","walking"]',
          amenities: '["Walking Trails"]',
          is_favorite: 1,
          distance_km: 0.55,
          saved_at: '2026-01-01T00:00:00Z',
        },
      ],
    ];
  };

  const req = {
    user: { id: 1 },
    query: { lat: '12.9716', lng: '77.5946', category: 'park', q: 'Cubbon', sort: 'distance' },
  };
  const res = createMockRes();
  await getFavorites(req, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 1);
  assert.equal(res.body.favorites[0].name, 'Cubbon Park');
  assert.equal(res.body.favorites[0].is_favorite, true);
  assert.equal(res.body.favorites[0].distance_km, 0.55);
  assert.match(capturedSql, /distance_km/);
  assert.match(capturedSql, /ORDER BY distance_km ASC/);
  assert.equal(capturedParams[3], 1);
  assert.equal(capturedParams[4], 'park');
});

test('getFavorites rejects invalid coordinates', async () => {
  const req = { user: { id: 1 }, query: { lat: '999', lng: '77.5' } };
  const res = createMockRes();
  await getFavorites(req, res, (err) => {
    throw err;
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /Invalid lat\/lng/);
});

test('addFavorite inserts place and returns 201', async (t) => {
  const originalQuery = pool.query.bind(pool);
  t.after(() => {
    pool.query = originalQuery;
  });

  const calls = [];
  pool.query = async (sql, params) => {
    calls.push({ sql, params });
    if (sql.startsWith('SELECT id FROM places')) {
      return [[{ id: 10 }]];
    }
    return [{ affectedRows: 1 }];
  };

  const req = { user: { id: 1 }, params: {}, body: { place_id: 10 } };
  const res = createMockRes();
  await addFavorite(req, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, { place_id: 10, is_favorite: true });
  assert.equal(calls.length, 2);
});

test('removeFavorite deletes favorite and returns is_favorite false', async (t) => {
  const originalQuery = pool.query.bind(pool);
  t.after(() => {
    pool.query = originalQuery;
  });

  let deletedParams = [];
  pool.query = async (_sql, params) => {
    deletedParams = params;
    return [{ affectedRows: 1 }];
  };

  const req = { user: { id: 7 }, params: { placeId: '12' } };
  const res = createMockRes();
  await removeFavorite(req, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { place_id: 12, is_favorite: false });
  assert.deepEqual(deletedParams, [7, 12]);
});

test('toggleFavorite adds when absent and removes when present', async (t) => {
  const originalQuery = pool.query.bind(pool);
  t.after(() => {
    pool.query = originalQuery;
  });

  let existingRows = [];
  pool.query = async (sql) => {
    if (sql.startsWith('SELECT id FROM places')) return [[{ id: 3 }]];
    if (sql.startsWith('SELECT id FROM user_favorites')) return [existingRows];
    return [{ affectedRows: 1 }];
  };

  const req = { user: { id: 1 }, params: { placeId: '3' } };
  const res1 = createMockRes();
  await toggleFavorite(req, res1, (err) => {
    throw err;
  });
  assert.deepEqual(res1.body, { place_id: 3, is_favorite: true });

  existingRows = [{ id: 99 }];
  const res2 = createMockRes();
  await toggleFavorite(req, res2, (err) => {
    throw err;
  });
  assert.deepEqual(res2.body, { place_id: 3, is_favorite: false });
});
