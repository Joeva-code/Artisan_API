import express from 'express';
import {
  createBooking,
  getMyBookings,
  getArtisanBookings,
  updateBookingStatus,
  cancelBooking
} from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/', createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/artisan-bookings', getArtisanBookings);
router.patch('/:id/status', updateBookingStatus);
router.post('/:id/cancel', cancelBooking);

export default router;