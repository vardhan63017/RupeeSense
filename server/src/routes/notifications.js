import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import * as notif from '../controllers/notificationController.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(notif.list));
router.post('/preferences', asyncHandler(notif.preferences));
router.patch('/preferences', asyncHandler(notif.preferences));
router.patch('/:id/read', asyncHandler(notif.markRead));
router.post('/test-daily-summary', asyncHandler(notif.testDailySummary));

export default router;
