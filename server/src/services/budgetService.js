import mongoose from 'mongoose';
import { BudgetPlan } from '../models/BudgetPlan.js';
import { ApiError } from '../utils/apiError.js';
import { addDays, daysBetween, todayLocal, localDateString } from '../utils/time.js';
import { totalsByDate } from './transactionService.js';

export async function getActivePlan(userId) {
  return BudgetPlan.findOne({ userId, isActive: true }).sort({ createdAt: -1 });
}

// Days where the cycle date window contains `date` → 1-based cycle day number, else null.
export function cycleDayFor(plan, dateStr) {
  const start = plan.cycleStartDate;
  const end = addDays(plan.cycleStartDate, plan.cycleDays - 1);
  if (dateStr < start || dateStr > end) return null;
  return daysBetween(start, dateStr) + 1;
}

// Deterministic daily-allowance engine. Integer paise in, integer paise out.
export function computeDailyBreakdown(plan, dateStr, spentByDate, spentTodayPaise) {
  const availablePaise =
    plan.mode === 'smart'
      ? plan.monthlyIncomePaise - plan.fixedCommitmentsPaise - plan.plannedSavingsPaise
      : plan.monthlyIncomePaise;

  const dayNumber = cycleDayFor(plan, dateStr);
  const baseAllowancePaise = Math.floor(availablePaise / plan.cycleDays);
  const lastDayAllowancePaise = availablePaise - baseAllowancePaise * (plan.cycleDays - 1);
  const allowanceTodayPaise = dayNumber === plan.cycleDays ? lastDayAllowancePaise : baseAllowancePaise;
  const cycleEndDate = addDays(plan.cycleStartDate, plan.cycleDays - 1);

  const plannedCumulativePaise =
    dayNumber === null ? 0 : dayNumber === plan.cycleDays
      ? availablePaise
      : Math.min(availablePaise, baseAllowancePaise * dayNumber);

  const actualCumulativePaise = Object.entries(spentByDate || {})
    .filter(([date]) => date <= dateStr)
    .filter(([date]) => !dayNumber || (date >= plan.cycleStartDate && date <= cycleEndDate))
    .reduce((sum, [, paise]) => sum + paise, 0);

  const variancePaise = dayNumber === null ? 0 : allowanceTodayPaise - spentTodayPaise;
  const cumulativeVariancePaise = plannedCumulativePaise - actualCumulativePaise;

  const status =
    dayNumber === null
      ? 'no_plan'
      : spentTodayPaise > allowanceTodayPaise
        ? 'exceeded'
        : cumulativeVariancePaise >= 0
          ? 'on_track'
          : 'within_budget';

  return {
    date: dateStr,
    dayNumber,
    mode: plan.mode,
    monthlyIncomePaise: plan.monthlyIncomePaise,
    availablePaise,
    allowancePaise: allowanceTodayPaise,
    spentPaise: spentTodayPaise,
    variancePaise,
    plannedCumulativePaise,
    actualCumulativePaise,
    cumulativeVariancePaise,
    cycleStartDate: plan.cycleStartDate,
    cycleEndDate,
    cycleDays: plan.cycleDays,
    status,
  };
}

// Convenience: computes everything the daily plan needs for a user+date from the database.
export async function getDailyPlanForDate(userId, user, dateStr) {
  const tz = user.settings.timezone;
  const plan = await getActivePlan(userId);
  const from = plan ? plan.cycleStartDate : dateStr;
  const spentByDate = await totalsByDate(userId, from, plan ? addDays(plan.cycleStartDate, plan.cycleDays - 1) : dateStr);
  const spentTodayPaise = spentByDate[dateStr] || 0;
  if (!plan) {
    return {
      date: dateStr,
      dayNumber: null,
      mode: null,
      allowancePaise: null,
      spentPaise: spentTodayPaise,
      variancePaise: null,
      plannedCumulativePaise: 0,
      actualCumulativePaise: spentTodayPaise,
      cumulativeVariancePaise: null,
      cycleStartDate: null,
      cycleEndDate: null,
      cycleDays: null,
      status: 'no_plan',
      hasPlan: false,
    };
  }
  const breakdown = computeDailyBreakdown(plan, dateStr, spentByDate, spentTodayPaise);
  return { ...breakdown, hasPlan: true };
}

export async function upsertPlan(user, body) {
  const isUpdate = body.id !== undefined || body.replace !== false;
  const existing = await getActivePlan(user.id);

  const monthlyIncomePaise = parseMoney(body.monthlyIncome ?? body.monthlyIncomePaise, 'monthlyIncome');
  const cycleStartDate = parseDate(body.cycleStartDate, existing, user);
  let cycleDays;
  if (body.cycleDays !== undefined) {
    cycleDays = Number(body.cycleDays);
    if (!Number.isInteger(cycleDays) || cycleDays < 1 || cycleDays > 366) {
      throw new ApiError(400, 'INVALID_CYCLE', 'cycleDays must be an integer between 1 and 366');
    }
  } else if (body.cycleEndDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.cycleEndDate)) {
      throw new ApiError(400, 'INVALID_CYCLE', 'cycleEndDate must be YYYY-MM-DD');
    }
    cycleDays = daysBetween(cycleStartDate, body.cycleEndDate) + 1;
    if (cycleDays < 1 || cycleDays > 366) {
      throw new ApiError(400, 'INVALID_CYCLE', 'cycleEndDate must end at least 1 day after cycleStartDate (max 366 days)');
    }
  } else if (existing) {
    cycleDays = existing.cycleDays;
  } else {
    cycleDays = 30;
  }

  const mode = body.mode || existing?.mode || 'simple';
  if (!['simple', 'smart'].includes(mode)) {
    throw new ApiError(400, 'INVALID_MODE', `mode must be 'simple' or 'smart'`);
  }
  const fixedCommitmentsPaise = body.fixedCommitments !== undefined || body.fixedCommitmentsPaise !== undefined
    ? parseMoney(body.fixedCommitments ?? body.fixedCommitmentsPaise, 'fixedCommitments')
    : existing?.fixedCommitmentsPaise || 0;
  const plannedSavingsPaise = body.plannedSavings !== undefined || body.plannedSavingsPaise !== undefined
    ? parseMoney(body.plannedSavings ?? body.plannedSavingsPaise, 'plannedSavings')
    : existing?.plannedSavingsPaise || 0;

  if (mode === 'smart') {
    const available = monthlyIncomePaise - fixedCommitmentsPaise - plannedSavingsPaise;
    if (available < 0) {
      throw new ApiError(400, 'INVALID_PLAN', 'Fixed commitments plus planned savings cannot exceed monthly income in smart mode');
    }
    if (available === 0) {
      throw new ApiError(400, 'INVALID_PLAN', 'Smart mode requires some income left after commitments and savings');
    }
  }

  let doc;
  if (existing && isUpdate) {
    existing.mode = mode;
    existing.monthlyIncomePaise = monthlyIncomePaise;
    existing.fixedCommitmentsPaise = fixedCommitmentsPaise;
    existing.plannedSavingsPaise = plannedSavingsPaise;
    existing.cycleStartDate = cycleStartDate;
    existing.cycleDays = cycleDays;
    return existing.save();
  }
  await BudgetPlan.updateMany({ userId: user.id }, { $set: { isActive: false } });
  doc = await BudgetPlan.create({
    userId: user.id,
    mode,
    monthlyIncomePaise,
    fixedCommitmentsPaise,
    plannedSavingsPaise,
    cycleStartDate,
    cycleDays,
    isActive: true,
    timezone: user.settings.timezone,
  });
  return doc;
}

function parseMoney(value, field) {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n) || n < 0) {
    throw new ApiError(400, 'INVALID_PLAN', `${field} must be a number`);
  }
  const paise = Math.round(n * 100);
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new ApiError(400, 'INVALID_PLAN', `${field} is too large or invalid`);
  }
  return paise;
}

function parseDate(value, existing, user) {
  const tz = user.settings.timezone;
  if (value === undefined || value === null || value === '') {
    return existing?.cycleStartDate || todayLocal(tz);
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ApiError(400, 'INVALID_PLAN', 'cycleStartDate must be a YYYY-MM-DD date');
  }
  return localDateString(value, tz);
}
