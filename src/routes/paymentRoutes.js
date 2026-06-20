import express from 'express';
import {
  getBookingPayments,
  initializeBookingPayment,
  verifyBookingPayment
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticate);

router.post('/bookings/:bookingId/initialize', validate({
  params: [
    { field: 'bookingId', required: true, uuid: true, label: 'booking ID' }
  ]
}), initializeBookingPayment);

router.get('/verify/:reference', validate({
  params: [
    { field: 'reference', required: true, type: 'string', maxLength: 100 }
  ]
}), verifyBookingPayment);

router.get('/bookings/:bookingId', validate({
  params: [
    { field: 'bookingId', required: true, uuid: true, label: 'booking ID' }
  ]
}), getBookingPayments);

export default router;
