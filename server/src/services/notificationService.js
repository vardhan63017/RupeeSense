import Notification from '../models/Notification.js';
import { ApiError } from '../utils/apiError.js';
import mongoose from 'mongoose';

export async function listNotifications(user, { limit = 50, unreadOnly = false } = {}) {
  const filter = { userId: user.id };
  if (unreadOnly) filter.readAt = null;
  const items = await Notification.find(filter).sort({ createdAt: -1 }).limit(Math.min(limit, 100));
  const unreadCount = await Notification.countDocuments({ userId: user.id, readAt: null });
  return { items, unreadCount };
}

export async function markNotificationRead(user, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'INVALID_ID', 'Invalid notification id');
  const n = await Notification.findById(id);
  if (!n || String(n.userId) !== String(user.id)) throw new ApiError(404, 'NOT_FOUND', 'Notification not found');
  n.readAt = new Date();
  await n.save();
  return n;
}

export async function updateNotificationPreferences(user, body) {
  const { notificationsEnabled, notificationTime } = body;
  if (notificationsEnabled !== undefined && typeof notificationsEnabled !== 'boolean') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'notificationsEnabled must be true or false');
  }
  if (notificationTime !== undefined && !/^([01]?\d|2[0-3]):([0-5]\d)$/.test(notificationTime)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'notificationTime must be in HH:MM 24-hour format');
  }
  user.settings.notificationsEnabled = notificationsEnabled ?? user.settings.notificationsEnabled;
  user.settings.notificationTime = notificationTime ?? user.settings.notificationTime;
  await user.save();
  return user;
}
