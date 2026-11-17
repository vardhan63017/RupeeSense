import mongoose from 'mongoose';
import { getActivePlan, computeDailyBreakdown, cycleDayFor } from './budgetService.js';
import {
  ledgerTotals,
  totalsByDate,
  spendingByCategory,
  listTransactions,
} from './transactionService.js';
import { addDays, daysBetween, todayLocal } from '../utils/time.js';
import { Transaction } from '../models/Transaction.js';

export async function getDashboardSummary(user) {
  const userId = user.id;
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  const plan = await getActivePlan(userId);

  const [allTime] = await Promise.all([ledgerTotals(userId)]);

  let cycle = null;
  let daily = null;
  const series = [];
  let breakdown = { items: [], totalPaise: 0 };

  if (plan) {
    const cycleEndDate = addDays(plan.cycleStartDate, plan.cycleDays - 1);
    const spentByDate = await totalsByDate(userId, plan.cycleStartDate, cycleEndDate);
    const spentTodayPaise = spentByDate[today] || 0;
    daily = { ...computeDailyBreakdown(plan, today, spentByDate, spentTodayPaise), hasPlan: true };
    cycle = {
      cycleStartDate: plan.cycleStartDate,
      cycleEndDate,
      cycleDays: plan.cycleDays,
      mode: plan.mode,
      monthlyIncomePaise: plan.monthlyIncomePaise,
    };
    cycle.incomePaise = await incomeInWindow(userId, plan.cycleStartDate, today);
    cycle.expensePaise = Object.entries(spentByDate)
      .filter(([date]) => date <= today)
      .reduce((s, [, v]) => s + v, 0);

    breakdown = await spendingByCategory(userId, plan.cycleStartDate, cycleEndDate);

    // Planned-vs-actual cumulative series, one point per elapsed cycle day.
    const elapsedDays = Math.min(
      plan.cycleDays,
      daysBetween(plan.cycleStartDate, today) + 1,
    );
    let cumPlanned = 0;
    for (let i = 0; i < elapsedDays; i++) {
      const date = addDays(plan.cycleStartDate, i);
      const dayNum = cycleDayFor(plan, date);
      const allowance =
        dayNum === plan.cycleDays
          ? daily.availablePaise - Math.floor(daily.availablePaise / plan.cycleDays) * (plan.cycleDays - 1)
          : Math.floor(daily.availablePaise / plan.cycleDays);
      cumPlanned += allowance;
      series.push({
        date,
        label: `D${dayNum ?? i + 1}`,
        plannedCumulativePaise: cumPlanned,
        actualCumulativePaise: 0,
      });
    }
    let runningActual = 0;
    for (const point of series) {
      runningActual += spentByDate[point.date] || 0;
      point.actualCumulativePaise = runningActual;
    }
  }

  const recent = await listTransactions(user, { limit: 6 });

  return {
    balancePaise: allTime.balancePaise,
    totalIncomePaise: allTime.totalIncomePaise,
    totalExpensePaise: allTime.totalExpensePaise,
    today,
    cycle,
    daily,
    breakdown,
    series,
    recentTransactions: recent.items,
  };
}

async function incomeInWindow(userId, from, to) {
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
  return res[0]?.total || 0;
}

export async function getDashboardBreakdown(user, query = {}) {
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  const from = query.from && /^\d{4}-\d{2}-\d{2}$/.test(query.from) ? query.from : todayLocal(tz).slice(0, 8) + '01';
  const to = query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to) ? query.to : today;
  const plan = await getActivePlan(user.id);
  const windowStart = plan && plan.isActive ? (from < plan.cycleStartDate ? from : plan.cycleStartDate) : from;

  const [expense, income] = await Promise.all([
    spendingByCategory(user.id, windowStart, to, 'expense'),
    spendingByCategory(user.id, windowStart, to, 'income'),
  ]);

  const weekEnd = today;
  const weekStart = addDays(today, -6);
  const prevWeekEnd = addDays(today, -7);
  const prevWeekStart = addDays(today, -13);
  const [thisWeek, lastWeek] = await Promise.all([
    spendingByCategory(user.id, weekStart, weekEnd),
    spendingByCategory(user.id, prevWeekStart, prevWeekEnd),
  ]);

  const { totalsByDate: totalsByDateFn } = await import('./transactionService.js');
  const weekByDay = await totalsByDateFn(user.id, weekStart, weekEnd);

  return {
    from: windowStart,
    to,
    expenses: expense,
    incomes: income,
    weeklyComparison: {
      thisWeek: { from: weekStart, to: weekEnd, totalPaise: thisWeek.totalPaise, items: thisWeek.items.slice(0, 5) },
      lastWeek: { from: prevWeekStart, to: prevWeekEnd, totalPaise: lastWeek.totalPaise, items: lastWeek.items.slice(0, 5) },
      changePaise: thisWeek.totalPaise - lastWeek.totalPaise,
    },
    weekSeries: Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      return { date, label: date.slice(8), spentPaise: weekByDay[date] || 0 };
    }),
  };
}
