import { Router } from 'express';
import {
  addReview,
  createPlace,
  getCategories,
  getFallbackLocation,
  getNearbyPlaces,
  getPlaceById,
  importOsmPlaces,
  reverseGeocode,
} from '../controllers/placesController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/categories', getCategories);
router.get('/nearby', optionalAuth, getNearbyPlaces);
router.get('/reverse-geocode', reverseGeocode);
router.get('/fallback-location', getFallbackLocation);
router.post('/import-osm', optionalAuth, importOsmPlaces);
router.get('/:id', optionalAuth, getPlaceById);
router.post('/', requireAuth, createPlace);
router.post('/:id/reviews', requireAuth, addReview);

export default router;
