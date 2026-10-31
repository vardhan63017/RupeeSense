import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import * as cats from '../controllers/categoryController.js';

const router = Router();
router.use(requireAuth);

router.get('/categories/', asyncHandler(cats.list));
router.post('/categories/', asyncHandler(cats.create));
router.patch('/categories/:id', asyncHandler(cats.update));
router.post('/categories/:id/archive', asyncHandler(cats.archive));

export default router;


