import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import pool from '../src/config/db.js';
import {
  getFallbackLocation,
  importOsmPlaces,
  reverseGeocode,
} from '../src/controllers/placesController.js';

function createMockRes() {
  return {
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
}

test('reverseGeocode validates coordinates and returns fallback label when offline', async (t) => {
  const originalGet = axios.get;
  t.after(() => {
    axios.get = originalGet;
  });

  const badRes = createMockRes();
  await reverseGeocode({ query: { lat: '999', lng: '77.5' } }, badRes);
  assert.equal(badRes.statusCode, 400);

  axios.get = async () => {
    throw new Error('network offline');
  };
  const okRes = createMockRes();
  await reverseGeocode({ query: { lat: '23.0225', lng: '72.5714' } }, okRes);
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.source, 'coordinates-fallback');
  assert.match(okRes.body.label, /23\.0225/);
});

test('getFallbackLocation falls back to Bengaluru Demo Hub when IP API fails', async (t) => {
  const originalGet = axios.get;
  t.after(() => {
    axios.get = originalGet;
  });

  axios.get = async () => {
    throw new Error('timeout');
  };
  const res = createMockRes();
  await getFallbackLocation({}, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.source, 'demo-hub');
  assert.equal(res.body.lat, 12.9716);
});

test('importOsmPlaces inserts non-null review_count, best_time, and external_osm_id', async (t) => {
  const originalGet = axios.get;
  const originalQuery = pool.query.bind(pool);
  const originalKey = process.env.GEOAPIFY_API_KEY;
  process.env.GEOAPIFY_API_KEY = 'test-key';

  t.after(() => {
    axios.get = originalGet;
    pool.query = originalQuery;
    if (originalKey === undefined) delete process.env.GEOAPIFY_API_KEY;
    else process.env.GEOAPIFY_API_KEY = originalKey;
  });

  axios.get = async () => ({
    data: {
      features: [
        {
          properties: {
            place_id: 'abc123',
            name: 'City Hospital',
            categories: ['healthcare.hospital'],
            formatted: 'CG Road, Ahmedabad',
            city: 'Ahmedabad',
            lat: 23.03,
            lon: 72.56,
          },
        },
      ],
    },
  });

  let insertedParams = null;
  pool.query = async (_sql, params) => {
    insertedParams = params;
    return [{ affectedRows: 1 }];
  };

  const res = createMockRes();
  await importOsmPlaces({ body: { lat: 23.03, lng: 72.56, radius_km: 3 } }, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.imported, 1);
  assert.equal(insertedParams[0], 'geoapify_abc123');
  assert.equal(insertedParams[2], 'hospital');
  assert.equal(typeof insertedParams[10], 'number'); // review_count
  assert.equal(insertedParams[15], 'any'); // best_time
});
