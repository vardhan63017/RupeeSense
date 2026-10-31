import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import * as txns from '../controllers/transactionController.js';

const router = Router();
router.use(requireAuth);

router.get('/transactions/', asyncHandler(txns.list));
router.post('/transactions/', asyncHandler(txns.create));
router.get('/transactions/:id', asyncHandler(txns.getOne));
router.patch('/transactions/:id', asyncHandler(txns.update));
router.delete('/transactions/:id', asyncHandler(txns.remove));

export default router;

