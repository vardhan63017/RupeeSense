import { Router } from 'express';
import { asyncHandler } from '../utils/apiError.js';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', asyncHandler(auth.register));
router.post('/login', asyncHandler(auth.login));
router.post('/verify-email', asyncHandler(auth.verifyEmail));
router.post('/resend-code', asyncHandler(auth.resendCode));
router.post('/forgot-password', asyncHandler(auth.forgotPassword));
router.post('/reset-password', asyncHandler(auth.resetPassword));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.patch('/me', requireAuth, asyncHandler(auth.updateProfile));

export default router;
