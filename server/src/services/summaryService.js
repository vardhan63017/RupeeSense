import { DailySummary } from '../models/DailySummary.js';
import Notification from '../models/Notification.js';
import { User } from '../models/User.js';
import { getDailyPlanForDate } from './budgetService.js';
import { formatRupees } from '../utils/money.js';
import { addDays, todayLocal } from '../utils/time.js';

function buildSummaryMessage(planStatus) {
  if (!planStatus.hasPlan) {
    return `Today you spent ${formatRupees(planStatus.spentPaise)}. You haven't set up a budget plan yet — create one in Settings so I can track your daily allowance for you.`;
  }
  if (planStatus.dayNumber === null) {
    return `Today you spent ${formatRupees(planStatus.spentPaise)}. Your budget cycle runs from ${planStatus.cycleStartDate} to ${planStatus.cycleEndDate}, so no daily allowance applies today.`;
  }
  if (planStatus.variancePaise < 0) {
    const over = Math.abs(planStatus.variancePaise);
    const cumAhead = planStatus.cumulativeVariancePaise;
    const cumText =
      cumAhead > 0
        ? ` Your cumulative monthly position is still ${formatRupees(cumAhead)} ahead of plan.`
        : cumAhead < 0
          ? ` Your cumulative monthly position is ${formatRupees(Math.abs(cumAhead))} behind plan.`
          : ' Your cumulative monthly position is exactly on plan.';
    return `You spent ${formatRupees(planStatus.spentPaise)} today against your ${formatRupees(planStatus.allowancePaise)} allowance. You exceeded today's allowance by ${formatRupees(over)}.${cumText}`;
  }
  return `You spent ${formatRupees(planStatus.spentPaise)} today from your ${formatRupees(planStatus.allowancePaise)} allowance. You have ${formatRupees(planStatus.variancePaise)} of your daily allowance unspent. Good job staying within your plan.${planStatus.cumulativeVariancePaise < 0 ? ` Note: your cumulative monthly position is ${formatRupees(Math.abs(planStatus.cumulativeVariancePaise))} behind plan.` : ''}`;
}

// Upsert by (userId, date) → duplicate-safe. Returns { summary, created }.
export async function generateDailySummary(user, dateStr, { notify = true } = {}) {
  const status = await getDailyPlanForDate(user.id, user, dateStr);
  const message = buildSummaryMessage(status);
  const doc = {
    userId: user.id,
    date: dateStr,
    timezone: user.settings.timezone,
    mode: status.mode || 'simple',
    allowancePaise: status.allowancePaise || 0,
    spentPaise: status.spentPaise,
    variancePaise: status.variancePaise ?? status.allowancePaise - status.spentPaise,
    plannedCumulativePaise: status.plannedCumulativePaise || 0,
    actualCumulativePaise: status.actualCumulativePaise || 0,
    cumulativeVariancePaise: status.cumulativeVariancePaise ?? 0,
    status: status.status === 'no_plan' ? 'no_plan' : status.status,
    message,
  };
  const summary = await DailySummary.findOneAndUpdate(
    { userId: user.id, date: dateStr },
    { $set: doc },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  let didCreate = !summary.createdAt || Date.now() - summary.createdAt.getTime() < 50;
  if (notify && user.settings.notificationsEnabled) {
    await Notification.findOneAndUpdate(
      { userId: user.id, type: 'daily_summary', refDate: dateStr },
      {
        $setOnInsert: {
          userId: user.id,
          type: 'daily_summary',
          title: `Daily money summary — ${dateStr}`,
          body: message,
          refDate: dateStr,
        },
      },
      { upsert: true },
    );
  }
  return { summary, created: didCreate };
}

// Recovery: fills gaps for the last `days` days. Returns number created.
export async function generateMissedSummaries(user, { days = 3, notify = true } = {}) {
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  let created = 0;
  for (let i = 0; i < days; i++) {
    const date = addDays(today, -i);
    if (date < today) {
      const existing = await DailySummary.findOne({ userId: user.id, date });
      // Only backfill days with data and no summary yet.
      if (!existing) {
        const { created: wasCreated } = await generateDailySummary(user, date, { notify: notify && i === 1 });
        if (wasCreated) created++;
      }
    }
  }
  return created;
}

export async function listSummaries(user, { limit = 30 } = {}) {
  return DailySummary.find({ userId: user.id }).sort({ date: -1 }).limit(Math.min(limit, 90));
}
