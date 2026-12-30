import { Router } from 'express';
import { getAiSuggestions, getRecommendations } from '../controllers/recommendationsController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getRecommendations);
router.post('/ai-suggest', optionalAuth, getAiSuggestions);

export default router;
