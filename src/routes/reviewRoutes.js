import express from 'express';
import {
  createReview,
  getArtisanReviews,
  updateReview
} from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.get('/artisan/:artisanId', validate({
  params: [
    { field: 'artisanId', required: true, uuid: true, label: 'artisan ID' }
  ]
}), getArtisanReviews);

// Protected routes
router.use(authenticate);
router.post('/', validate({
  body: [
    { field: 'bookingId', required: true, uuid: true, label: 'booking ID' },
    { field: 'rating', required: true, type: 'number', min: 1, max: 5 },
    { field: 'comment', type: 'string', maxLength: 2000 }
  ]
}), createReview);
router.put('/:id', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'review ID' }
  ],
  body: [
    { field: 'rating', type: 'number', min: 1, max: 5 },
    { field: 'comment', type: 'string', maxLength: 2000 }
  ]
}), updateReview);

export default router;
