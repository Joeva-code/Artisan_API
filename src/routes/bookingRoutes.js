import express from 'express';
import {
  createBooking,
  getBookingById,
  getMyBookings,
  getArtisanBookings,
  updateBookingStatus,
  cancelBooking
} from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/', validate({
  body: [
    { field: 'serviceId', required: true, uuid: true, label: 'service ID' },
    { field: 'scheduledDate', required: true, date: true, label: 'scheduled date' },
    { field: 'notes', type: 'string', maxLength: 2000 }
  ]
}), createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/artisan-bookings', getArtisanBookings);
router.get('/:id', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'booking ID' }
  ]
}), getBookingById);
router.patch('/:id/status', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'booking ID' }
  ],
  body: [
    { field: 'status', required: true, type: 'string', enum: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'] }
  ]
}), updateBookingStatus);
router.post('/:id/cancel', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'booking ID' }
  ]
}), cancelBooking);

export default router;
