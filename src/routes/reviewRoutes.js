import express from 'express';
import {
  createReview,
  getArtisanReviews,
  updateReview
} from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/artisan/:artisanId', getArtisanReviews);

// Protected routes
router.use(authenticate);
router.post('/', createReview);
router.put('/:id', updateReview);

export default router;