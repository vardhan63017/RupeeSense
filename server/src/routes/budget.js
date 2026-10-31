import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import * as budget from '../controllers/budgetController.js';

const router = Router();
router.use(requireAuth);

router.get('/budget-plan/current', asyncHandler(budget.current));
router.post('/budget-plan', asyncHandler(budget.savePlan));
router.get('/daily-plan/today', asyncHandler(budget.today));
router.get('/daily-plan/history', asyncHandler(budget.history));

export default router;
