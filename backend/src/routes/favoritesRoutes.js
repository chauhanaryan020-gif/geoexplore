import { Router } from 'express';
import {
  addFavorite,
  getFavorites,
  removeFavorite,
  toggleFavorite,
} from '../controllers/favoritesController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getFavorites);
router.post('/', requireAuth, addFavorite);
router.post('/:placeId', requireAuth, toggleFavorite);
router.delete('/:placeId', requireAuth, removeFavorite);

export default router;
