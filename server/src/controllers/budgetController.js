import { asyncHandler } from '../utils/apiError.js';
import { getActivePlan, getDailyPlanForDate, upsertPlan, cycleDayFor, computeDailyBreakdown } from '../services/budgetService.js';
import { totalsByDate, ledgerTotals } from '../services/transactionService.js';
import { addDays, todayLocal } from '../utils/time.js';

export const current = asyncHandler(async (req, res) => {
  const plan = await getActivePlan(req.user.id);
  if (!plan) {
    return res.json({ success: true, data: { plan: null } });
  }
  res.json({
    success: true,
    data: {
      plan: {
        id: plan._id,
        mode: plan.mode,
        monthlyIncomePaise: plan.monthlyIncomePaise,
        monthlyIncome: plan.monthlyIncomePaise / 100,
        fixedCommitmentsPaise: plan.fixedCommitmentsPaise,
        plannedSavingsPaise: plan.plannedSavingsPaise,
        cycleStartDate: plan.cycleStartDate,
        cycleDays: plan.cycleDays,
        cycleEndDate: addDays(plan.cycleStartDate, plan.cycleDays - 1),
        timezone: plan.timezone,
        isActive: plan.isActive,
        updatedAt: plan.updatedAt,
      },
    },
  });
});

export const savePlan = asyncHandler(async (req, res) => {
  await upsertPlan(req.user, req.body || {});
  const plan = await getActivePlan(req.user.id);
  const daily = await getDailyPlanForDate(req.user.id, req.user, todayLocal(req.user.settings.timezone));
  res.status(201).json({
    success: true,
    data: {
      plan: {
        id: plan._id,
        mode: plan.mode,
        monthlyIncomePaise: plan.monthlyIncomePaise,
        monthlyIncome: plan.monthlyIncomePaise / 100,
        fixedCommitmentsPaise: plan.fixedCommitmentsPaise,
        plannedSavingsPaise: plan.plannedSavingsPaise,
        cycleStartDate: plan.cycleStartDate,
        cycleDays: plan.cycleDays,
        cycleEndDate: addDays(plan.cycleStartDate, plan.cycleDays - 1),
        timezone: plan.timezone,
        isActive: plan.isActive,
        updatedAt: plan.updatedAt,
      },
      today: daily,
    },
  });
});

export const today = asyncHandler(async (req, res) => {
  const date = req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
    ? req.query.date
    : todayLocal(req.user.settings.timezone);
  const plan = await getDailyPlanForDate(req.user.id, req.user, date);
  res.json({ success: true, data: { plan } });
});

export const history = asyncHandler(async (req, res) => {
  const plan = await getActivePlan(req.user.id);
  const tz = req.user.settings.timezone;
  if (!plan) {
    return res.json({ success: true, data: { hasPlan: false, days: [] } });
  }
  const lastDays = Math.min(parseInt(req.query.days || '14', 10) || 14, 366);
  const today = req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : todayLocal(tz);
  const from = addDays(today, -(lastDays - 1));
  const cycleEnd = addDays(plan.cycleStartDate, plan.cycleDays - 1);
  const startDate = from > plan.cycleStartDate ? from : plan.cycleStartDate;
  const spentByDate = await totalsByDate(req.user.id, startDate, cycleEnd < today ? cycleEnd : today);
  const days = [];
  for (let date = startDate; date <= today && date <= cycleEnd; date = addDays(date, 1)) {
    const spentPaise = spentByDate[date] || 0;
    const d = computeDailyBreakdown(plan, date, spentByDate, spentPaise);
    days.push(d);
  }
  res.json({ success: true, data: { hasPlan: true, days } });
});
