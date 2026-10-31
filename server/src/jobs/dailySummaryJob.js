import { User } from '../models/User.js';
import { isNotificationTime, todayLocal } from '../utils/time.js';
import { generateDailySummary } from '../services/summaryService.js';

let cronTask = null;

export function startDailySummaryJob() {
  if (cronTask) return;
  import('node-cron')
    .then(({ default: cron }) => {
      // Every minute: users whose local wall-clock matches their notification time get their summary.
      cronTask = cron.schedule('* * * * *', async () => {
        await runDailySummarySweep();
      });
      console.log('[jobs] Daily summary scheduler running (checks every minute)');
    })
    .catch((err) => {
      console.error('[jobs] Failed to start scheduler:', err.message);
    });
}

export async function runDailySummarySweep(now = new Date()) {
  const nowMs = now;
  // Users with notifications enabled. Their per-user timezone decides "now".
  const users = await User.find({ 'settings.notificationsEnabled': true }).lean();
  let generated = 0;
  for (const user of users) {
    try {
      const tz = user.settings.timezone;
      const time = user.settings.notificationTime;
      if (!isNotificationTime(nowMs, time, tz)) continue;
      const date = todayLocal(tz);
      const { summary, created } = await generateDailySummary(userWaiter(user), date, { notify: true });
      if (created) {
        generated++;
        console.log(`[jobs] Daily summary generated for user ${user.email} (${date})`);
      }
    } catch (err) {
      console.error(`[jobs] Failed daily summary for user ${user.email}:`, err.message);
    }
  }
  return generated;
}

// runDailySummarySweep receives a lean object but generateDailySummary expects a doc-like user
function userWaiter(leanUser) {
  return {
    id: String(leanUser._id),
    settings: leanUser.settings,
  };
}

export function stopDailySummaryJob() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}
