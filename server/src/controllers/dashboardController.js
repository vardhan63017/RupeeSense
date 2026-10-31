import { asyncHandler } from '../utils/apiError.js';
import * as dashboard from '../services/dashboardService.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await dashboard.getDashboardSummary(req.user);
  res.json({ success: true, data });
});

export const breakdown = asyncHandler(async (req, res) => {
  const data = await dashboard.getDashboardBreakdown(req.user, req.query);
  res.json({ success: true, data });
});
