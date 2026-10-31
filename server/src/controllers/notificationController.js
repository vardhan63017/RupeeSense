import { asyncHandler } from '../utils/apiError.js';
import * as service from '../services/notificationService.js';
import { generateDailySummary, listSummaries } from '../services/summaryService.js';
import { todayLocal } from '../utils/time.js';

export const list = asyncHandler(async (req, res) => {
  const { items, unreadCount } = await service.listNotifications(req.user, {
    limit: parseInt(req.query.limit || '50', 10) || 50,
    unreadOnly: req.query.unreadOnly === 'true',
  });
  res.json({
    success: true,
    data: {
      unreadCount,
      items: items.map((n) => ({
        id: n._id,
        type: n.type,
        title: n.title,
        body: n.body,
        refDate: n.refDate,
        read: Boolean(n.readAt),
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
    },
  });
});

export const preferences = asyncHandler(async (req, res) => {
  const user = await service.updateNotificationPreferences(req.user, req.body || {});
  res.json({
    success: true,
    data: {
      settings: {
        notificationTime: user.settings.notificationTime,
        notificationsEnabled: user.settings.notificationsEnabled,
        timezone: user.settings.timezone,
      },
    },
  });
});

export const markRead = asyncHandler(async (req, res) => {
  const n = await service.markNotificationRead(req.user, req.params.id);
  res.json({ success: true, data: { id: n._id, read: true } });
});

// Dev/action endpoint: force-generate today's summary (duplicate-safe demonstration).
export const testDailySummary = asyncHandler(async (req, res) => {
  const date = req.body?.date && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
    ? req.body.date
    : todayLocal(req.user.settings.timezone);
  const { summary, created } = await generateDailySummary(req.user, date, {
    notify: req.body?.notify !== false,
  });
  res.json({
    success: true,
    data: {
      created,
      summaryId: summary._id,
      date,
      message: summary.message,
    },
  });
});
