import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import * as dash from '../controllers/dashboardController.js';

const router = Router();
router.use(requireAuth);

router.get('/dashboard/summary', asyncHandler(dash.summary));
router.get('/dashboard/breakdown', asyncHandler(dash.breakdown));

export default router;
