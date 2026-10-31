// Financial "tools" for the assistant. All math is deterministic and user-scoped.
// These functions are the single source of financial truth for assistant replies.
import {
  ledgerTotals,
  expenseTotalForDate,
  spendingByCategory,
  totalsByDate,
} from './transactionService.js';
import { getDailyPlanForDate, getActivePlan } from './budgetService.js';
import { listTransactions } from './transactionService.js';
import { addDays, todayLocal } from '../utils/time.js';
import { Transaction } from '../models/Transaction.js';
import mongoose from 'mongoose';

export async function getBalance(userId, user) {
  const t = await ledgerTotals(userId);
  return {
    balancePaise: t.balancePaise,
    totalIncomePaise: t.totalIncomePaise,
    totalExpensePaise: t.totalExpensePaise,
  };
}

async function windowTotals(userId, from, to) {
  const map = await totalsByDate(userId, from, to);
  const expense = Object.values(map).reduce((s, v) => s + v, 0);
  const res = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        type: 'income',
        transactionDate: { $gte: from, $lte: to },
      },
    },
    { $group: { _id: null, total: { $sum: '$amountPaise' } } },
  ]);
  return { expensePaise: expense, incomePaise: res[0]?.total || 0 };
}

export async function getIncomeSummary(userId, user) {
  const today = todayLocal(user.settings.timezone);
  const plan = await getActivePlan(userId);
  const from = plan?.cycleStartDate || today.slice(0, 8) + '01';
  const all = await ledgerTotals(userId);
  const cycleIncomeEntries = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        type: 'income',
        transactionDate: { $gte: from, $lte: today },
      },
    },
    { $group: { _id: '$incomeSource', totalPaise: { $sum: '$amountPaise' } } },
    { $sort: { totalPaise: -1 } },
  ]);
  return {
    allTimeIncomePaise: all.totalIncomePaise,
    cycleIncomePaise:
      plan && today >= plan.cycleStartDate && today <= addDays(plan.cycleStartDate, plan.cycleDays - 1)
        ? cycleIncomeEntries.reduce((s, r) => s + r.totalPaise, 0)
        : 0,
    budgetedIncomePaise: plan?.monthlyIncomePaise ?? null,
    bySource: cycleIncomeEntries.map((r) => ({ source: r._id || 'Other', totalPaise: r.totalPaise })),
  };
}

export async function getExpenseSummary(userId, user) {
  const today = todayLocal(user.settings.timezone);
  const plan = await getActivePlan(userId);
  const cycleEnd = plan ? addDays(plan.cycleStartDate, plan.cycleDays - 1) : today;
  const from = plan ? plan.cycleStartDate : today.slice(0, 8) + '01';
  const windowTot = await windowTotals(userId, from, today > cycleEnd ? cycleEnd : today);
  const all = await ledgerTotals(userId);
  return {
    todayExpensePaise: await expenseTotalForDate(userId, today),
    cycleExpensePaise: windowTot.expensePaise,
    allTimeExpensePaise: all.totalExpensePaise,
  };
}

// Category spending for a date window. category can be null → full breakdown.
export async function getCategorySpending(userId, user, { category = null, from = null, to = null } = {}) {
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  const dateFrom = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : today.slice(0, 8) + '01';
  const dateTo = to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : today;
  const { items, totalPaise } = await spendingByCategory(userId, dateFrom, dateTo, 'expense');
  if (category) {
    const match = items.find((i) => i.name.toLowerCase().includes(category.toLowerCase()));
    return {
      category: category,
      totalPaise: match ? match.totalPaise : 0,
      dateFrom,
      dateTo,
      share: match ? match.share : 0,
    };
  }
  return { dateFrom, dateTo, totalPaise, topCategory: items[0]?.name ?? null, items };
}

export async function getDailyBudgetStatus(userId, user) {
  const today = todayLocal(user.settings.timezone);
  return getDailyPlanForDate(userId, user, today);
}

export async function getMonthlyBudgetVariance(userId, user) {
  const today = todayLocal(user.settings.timezone);
  const daily = await getDailyPlanForDate(userId, user, today);
  return {
    date: today,
    hasPlan: daily.hasPlan,
    mode: daily.mode,
    budgetedIncomePaise: daily.monthlyIncomePaise ?? null,
    allowancePaise: daily.allowancePaise,
    plannedCumulativePaise: daily.plannedCumulativePaise,
    actualCumulativePaise: daily.actualCumulativePaise,
    cumulativeVariancePaise: daily.cumulativeVariancePaise,
    dayNumber: daily.dayNumber,
    cycleDays: daily.cycleDays,
  };
}

export async function getRecentTransactions(userId, user, { limit = 5, category = null } = {}) {
  const { items, total } = await listTransactions(user, { limit, categoryId: category || undefined });
  return {
    total,
    items: items.map((t) => ({
      id: t._id,
      type: t.type,
      amountPaise: t.amountPaise,
      description: t.description,
      categoryName: t.categoryId?.name || t.incomeSource || null,
      paymentMethod: t.paymentMethod,
      transactionDate: t.transactionDate,
    })),
  };
}

// Strict 7-day comparison: last 7 days vs the 7 before them.
export async function compareWeekly(userId, user) {
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  const thisWeekFrom = addDays(today, -6);
  const prevFrom = addDays(today, -13);
  const prevTo = addDays(today, -7);
  const [thisWeek, lastWeek] = await Promise.all([
    spendingByCategory(userId, thisWeekFrom, today),
    spendingByCategory(userId, prevFrom, prevTo),
  ]);
  return {
    thisWeek: { from: thisWeekFrom, to: today, totalPaise: thisWeek.totalPaise, topCategory: thisWeek.items[0]?.name ?? null },
    lastWeek: { from: prevFrom, to: prevTo, totalPaise: lastWeek.totalPaise, topCategory: lastWeek.items[0]?.name ?? null },
    changePaise: thisWeek.totalPaise - lastWeek.totalPaise,
  };
}
