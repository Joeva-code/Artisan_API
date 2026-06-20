import express from 'express';
import {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getMyServices
} from '../controllers/serviceController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.get('/', getServices);

// Protected routes must stay before /:id so they are not treated as service IDs.
router.get('/me/services', authenticate, getMyServices);
router.get('/:id', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'service ID' }
  ]
}), getServiceById);

router.post('/', authenticate, validate({
  body: [
    { field: 'title', required: true, type: 'string', maxLength: 120 },
    { field: 'description', type: 'string', maxLength: 2000 },
    { field: 'price', required: true, type: 'number', min: 0 },
    { field: 'duration', type: 'number', min: 1, max: 1440 },
    { field: 'category', required: true, type: 'string', maxLength: 80 }
  ]
}), createService);
router.put('/:id', authenticate, validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'service ID' }
  ],
  body: [
    { field: 'title', type: 'string', maxLength: 120 },
    { field: 'description', type: 'string', maxLength: 2000 },
    { field: 'price', type: 'number', min: 0 },
    { field: 'duration', type: 'number', min: 1, max: 1440 },
    { field: 'category', type: 'string', maxLength: 80 },
    { field: 'isActive', type: 'boolean' }
  ]
}), updateService);
router.delete('/:id', authenticate, validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'service ID' }
  ]
}), deleteService);

export default router;
