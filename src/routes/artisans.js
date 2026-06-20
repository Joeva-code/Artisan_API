import express from 'express';
import {
  getAllArtisans,
  getArtisanById,
  getArtisanAvailability,
  createArtisan,
  updateArtisan,
  deleteArtisan,
  searchArtisans
} from '../controllers/artisanController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/', getAllArtisans);
router.get('/search', searchArtisans);
router.get('/:id/availability', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'artisan ID' }
  ],
  query: [
    { field: 'serviceId', uuid: true, label: 'service ID' }
  ]
}), getArtisanAvailability);
router.get('/:id', validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'artisan ID' }
  ]
}), getArtisanById);

// Protected routes (authentication required)
router.post('/', authenticate, validate({
  body: [
    { field: 'businessName', required: true, type: 'string', maxLength: 120 },
    { field: 'businessLogo', type: 'string', maxLength: 500 },
    { field: 'description', type: 'string', maxLength: 2000 },
    { field: 'yearsOfExperience', type: 'number', min: 0, max: 80 },
    { field: 'address', type: 'string', maxLength: 250 },
    { field: 'city', type: 'string', maxLength: 80 },
    { field: 'state', type: 'string', maxLength: 80 },
    { field: 'locationLat', type: 'number', min: -90, max: 90 },
    { field: 'locationLng', type: 'number', min: -180, max: 180 }
  ]
}), createArtisan);
router.put('/:id', authenticate, validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'artisan ID' }
  ],
  body: [
    { field: 'businessName', type: 'string', maxLength: 120 },
    { field: 'businessLogo', type: 'string', maxLength: 500 },
    { field: 'description', type: 'string', maxLength: 2000 },
    { field: 'yearsOfExperience', type: 'number', min: 0, max: 80 },
    { field: 'isAvailable', type: 'boolean' },
    { field: 'address', type: 'string', maxLength: 250 },
    { field: 'city', type: 'string', maxLength: 80 },
    { field: 'state', type: 'string', maxLength: 80 },
    { field: 'locationLat', type: 'number', min: -90, max: 90 },
    { field: 'locationLng', type: 'number', min: -180, max: 180 }
  ]
}), updateArtisan);
router.delete('/:id', authenticate, authorize('ADMIN', 'ARTISAN'), validate({
  params: [
    { field: 'id', required: true, uuid: true, label: 'artisan ID' }
  ]
}), deleteArtisan);

export default router;
