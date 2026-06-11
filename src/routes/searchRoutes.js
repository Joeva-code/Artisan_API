import express from 'express';
import { search, getCategories } from '../controllers/searchController.js';

const router = express.Router();

router.get('/', search);
router.get('/categories', getCategories);

export default router;