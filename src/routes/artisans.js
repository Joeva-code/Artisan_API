import express from 'express';
import {
  getAllArtisans,
  getArtisanById,
  createArtisan,
  updateArtisan,
  deleteArtisan,
  searchArtisans
} from '../controllers/artisanController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/', getAllArtisans);
router.get('/search', searchArtisans);
router.get('/:id', getArtisanById);

// Protected routes (authentication required)
router.post('/', authenticate, createArtisan);
router.put('/:id', authenticate, updateArtisan);
router.delete('/:id', authenticate, authorize('ADMIN', 'ARTISAN'), deleteArtisan);

export default router;