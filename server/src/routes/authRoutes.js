import { Router } from 'express';
import { asyncHandler } from '../utils/apiError.js';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', asyncHandler(auth.register));
router.post('/login', asyncHandler(auth.login));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.patch('/me', requireAuth, asyncHandler(auth.updateProfile));

export default router;
