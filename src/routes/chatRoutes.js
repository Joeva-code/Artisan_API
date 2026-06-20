import express from 'express';
import {
  createOrGetBookingConversation,
  getConversationMessages,
  getMyConversations,
  markConversationAsRead
} from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticate);

router.get('/conversations', getMyConversations);
router.post('/conversations', validate({
  body: [
    { field: 'bookingId', required: true, uuid: true, label: 'booking ID' }
  ]
}), createOrGetBookingConversation);
router.get('/conversations/:id/messages', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'conversation ID' }
  ],
  query: [
    { field: 'page', type: 'number', min: 1 },
    { field: 'limit', type: 'number', min: 1, max: 100 }
  ]
}), getConversationMessages);
router.patch('/conversations/:id/read', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'conversation ID' }
  ]
}), markConversationAsRead);

export default router;
