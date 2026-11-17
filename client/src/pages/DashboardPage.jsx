import React, { useEffect, useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PlusCircle,
  MinusCircle,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import { useTransactionModal } from '../app/TransactionContext';
import { useSession } from '../app/SessionContext';
import { openChatWidget } from '../app/chatBus';
import { api, ApiRequestError } from '../lib/api';
import { rupees } from '../lib/money';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { openExpenseModal, openIncomeModal, dataVersion } = useTransactionModal();
  const { user } = useSession();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get('/dashboard/summary')
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiRequestError ? err.message : 'Failed to load your dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  const firstName = (user?.name || 'there').split(' ')[0];
  const formattedDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full' }).format(new Date());
  const hasData = summary && summary.totalIncomePaise + summary.totalExpensePaise > 0;
  const daily = summary?.daily;
  const cycle = summary?.cycle;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${firstName}`}
        subtitle={`Personal financial overview • ${formattedDate}`}
        actions={
          <>
            <SecondaryButton icon={MinusCircle} onClick={openExpenseModal} title="Record expense">
              Add Expense
            </SecondaryButton>
            <PrimaryButton icon={PlusCircle} onClick={openIncomeModal} title="Record income">
              Add Income
            </PrimaryButton>
          </>
        }
      />

      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
          </div>
          <LoadingSkeleton variant="table" />
        </div>
      )}

      {error && <ErrorState title="Could not load your dashboard" description={error} onRetry={() => window.location.reload()} />}

      {!loading && !error && summary && !hasData && (
        <EmptyState
          icon={Wallet}
          title="No financial transactions recorded yet"
          description="RupeeSense tracks your income, expense categories, and daily transactions with zero guess-work. Add your income to set up your daily money plan."
          actionLabel="Add First Income"
          onAction={openIncomeModal}
          secondaryActionLabel="Record Expense"
          onSecondaryAction={openExpenseModal}
        />
      )}

      {!loading && !error && hasData && (
        <>
          {/* Daily Money Plan Strip */}
          {!daily?.hasPlan ? (
            <div className="p-4 rounded-xl bg-amber-400/10 border border-amber-500/30 text-amber-800 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Daily plan not configured.</strong> Set your monthly income in{' '}
                  <button type="button" onClick={() => navigate('/settings')} className="underline font-semibold hover:text-amber-900">
                    Settings
                  </button>{' '}
                  to unlock your daily allowance tracking.
                </span>
              </div>
            </div>
          ) : daily.dayNumber === null ? (
            <div className="p-4 rounded-xl bg-amber-400/10 border border-amber-500/30 text-amber-800 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Your budget cycle has ended.</strong> Start a new cycle in{' '}
                  <button type="button" onClick={() => navigate('/settings')} className="underline font-semibold hover:text-amber-900">
                    Settings
                  </button>{' '}
                  to keep your daily allowance tracking up to date.
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-card p-5 border border-slate-200 shadow-subtle bg-surface">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Daily Money Plan — Day {daily.dayNumber} of {daily.cycleDays}
                    </h3>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                      {daily.mode} mode
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Allowance {rupees(daily.allowancePaise)} for {daily.date}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full ${
                    daily.status === 'exceeded' ? 'bg-rose-500/15 text-rose-600' : 'bg-violet-500/10 text-[#6A00F4]'
                  }`}
                >
                  {daily.status === 'exceeded'
                    ? `Over by ${rupees(Math.abs(daily.variancePaise))} today`
                    : `${rupees(daily.variancePaise)} of today's allowance unspent`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${daily.status === 'exceeded' ? 'bg-rose-500' : 'bg-[#6A00F4]'}`}
                  style={{
                    width: `${Math.min(100, daily.allowancePaise > 0 ? (daily.spentPaise / daily.allowancePaise) * 100 : daily.spentPaise > 0 ? 100 : 0)}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between mt-2 text-[11px] text-slate-500 gap-2">
                <span>
                  Planned so far: <strong className="text-slate-700">{rupees(daily.plannedCumulativePaise)}</strong> · Actual: <strong className="text-slate-700">{rupees(daily.actualCumulativePaise)}</strong>
                </span>
                <span className={daily.cumulativeVariancePaise >= 0 ? 'text-[#6A00F4] font-semibold' : 'text-rose-600 font-semibold'}>
                  Cumulative position: {daily.cumulativeVariancePaise >= 0 ? '' : '-'}
                  {rupees(Math.abs(daily.cumulativeVariancePaise))} {daily.cumulativeVariancePaise >= 0 ? 'ahead of plan' : 'behind plan'}
                </span>
              </div>
            </div>
          )}

          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Available Balance"
              value={rupees(summary.balancePaise)}
              subtitle="Income minus expenses, all time"
              icon={Wallet}
              variant="savings"
              badge="INR"
            />
            <StatCard
              title={cycle ? 'Income (this cycle)' : 'Total Income'}
              value={rupees(cycle ? cycle.incomePaise : summary.totalIncomePaise)}
              subtitle={cycle ? `Cycle from ${cycle.cycleStartDate}` : 'All time'}
              icon={ArrowUpRight}
              variant="income"
            />
            <StatCard
              title={daily?.dayNumber !== null && daily?.dayNumber ? 'Spent Today' : daily ? 'Spent Today' : cycle ? 'Expenses (this cycle)' : 'Total Expenses'}
              value={rupees(daily?.dayNumber !== null ? (daily?.spentPaise ?? 0) : (cycle ? cycle.expensePaise : summary.totalExpensePaise))}
              trend={
                daily?.spentPaise > 0
                  ? `${rupees(daily.spentPaise, { sign: false })}`
                  : cycle?.expensePaise !== summary.totalExpensePaise ? rupees(summary.totalExpensePaise) : undefined
              }
              trendDirection="down"
              trendLabel={daily?.spentPaise ? 'today' : 'total spent'}
              icon={ArrowDownRight}
              variant={daily?.status === 'exceeded' ? 'expense' : 'expense'}
              badge={daily?.status === 'exceeded' ? 'Over today' : undefined}
            />
            <StatCard
              title="Daily Allowance"
              value={daily?.hasPlan && daily.dayNumber !== null ? rupees(daily.allowancePaise) : '—'}
              trend={daily?.hasPlan ? `+${rupees(Math.abs(daily.cumulativeVariancePaise))}` : undefined}
              trendDirection={daily?.cumulativeVariancePaise >= 0 ? 'up' : 'down'}
              trendLabel={daily?.hasPlan ? 'vs plan' : 'configure plan'}
              icon={Sparkles}
              variant="default"
            />
          </div>

          {/* AI Insight Panel */}
          <div className="rounded-card p-5 bg-gradient-to-r from-[#2B0060] via-[#6A00F4] to-[#5800CC] text-white shadow-card relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-slate-50 transform skew-x-12 pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center text-violet-100">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-semibold tracking-wider uppercase text-violet-200">
                    Today&apos;s Money Insight
                  </span>
                </div>
                <h3 className="text-base font-semibold tracking-tight">
                  {daily?.hasPlan && daily.dayNumber !== null
                    ? daily.status === 'exceeded'
                      ? `You exceeded today's allowance by ${rupees(Math.abs(daily.variancePaise))}${daily.cumulativeVariancePaise >= 0 ? ', but you are still ahead of plan overall' : ''}`
                      : `${rupees(daily.variancePaise)} of today's allowance unspent`
                    : 'Set up your daily money plan to unlock insights'}
                </h3>
                <p className="text-xs text-violet-100/90 leading-relaxed">
                  {summary.breakdown.items.length > 0
                    ? `${summary.breakdown.items[0].name} is your top spending category (${rupees(summary.breakdown.items[0].totalPaise)}, ${summary.breakdown.items[0].share}% of cycle spending). Net balance: ${rupees(summary.balancePaise)}.`
                    : `No expenses recorded this cycle yet. Net balance: ${rupees(summary.balancePaise)}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={openChatWidget}
                className="inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl bg-white text-[#6A00F4] hover:bg-violet-50 transition-colors shadow-xs shrink-0"
              >
                <span>Ask RupeeSense AI</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Spending Breakdown */}
            <ChartCard
              title="Category Spending Breakdown"
              subtitle="Spending share across your categories this cycle"
              action={
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="text-xs text-[#6A00F4] font-semibold hover:underline"
                >
                  Manage Categories
                </button>
              }
            >
              <div className="w-full py-2 space-y-3.5">
                {summary.breakdown.items.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">No expenses this cycle yet.</p>
                )}
                {summary.breakdown.items.map((item) => (
                  <div key={item.categoryId || item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.name}</span>
                      <span className="font-semibold text-slate-900">
                        {rupees(item.totalPaise)} <span className="text-slate-500 font-normal">({item.share}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${item.share}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>

            {/* Planned vs Actual */}
            <ChartCard
              title="Planned vs Actual Spending"
              subtitle="Cumulative budget position across elapsed cycle days"
              action={
                <button type="button" onClick={() => navigate('/analytics')} className="text-xs text-[#6A00F4] font-semibold hover:underline">
                  Deep Analytics
                </button>
              }
            >
              <div className="w-full py-2">
                {summary.series.length > 0 && summary.series.some((p) => p.actualCumulativePaise > 0 || p.plannedCumulativePaise > 0) ? (
                  <CumulativeChart series={summary.series} />
                ) : (
                  <p className="text-xs text-slate-500 text-center py-10">Your cycle just started — charts appear as days pass.</p>
                )}
                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 pt-2">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-slate-400 inline-block rounded" /> Planned
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-[#6A00F4] inline-block rounded" /> Actual
                  </span>
                </div>
              </div>
            </ChartCard>
          </div>

          {/* Recent Transactions List */}
          <div className="bg-surface rounded-card p-5 border border-slate-200 shadow-subtle">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight">Recent Transactions</h3>
                <p className="text-xs text-slate-500 mt-0.5">Latest recorded income and expenses</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                className="text-xs text-[#6A00F4] font-semibold hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {summary.recentTransactions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No transactions recorded yet.</p>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/70 text-slate-500 font-semibold uppercase tracking-wider">
                        <th className="pb-3 pl-1">Date</th>
                        <th className="pb-3">Description</th>
                        <th className="pb-3">Category</th>
                        <th className="pb-3">Method</th>
                        <th className="pb-3 text-right pr-1">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {summary.recentTransactions.map((tx) => (
                        <tr key={tx._id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 pl-1 text-slate-500 font-mono text-[11px]">{tx.transactionDate}</td>
                          <td className="py-3 font-medium text-slate-900">{tx.description || '—'}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                              {tx.categoryId?.name || tx.incomeSource || '—'}
                            </span>
                          </td>
                          <td className="py-3 text-slate-500">{tx.paymentMethod}</td>
                          <td className={`py-3 text-right pr-1 font-semibold ${tx.type === 'income' ? 'text-[#6A00F4]' : 'text-slate-900'}`}>
                            {tx.type === 'income' ? '+ ' : '- '}
                            {rupees(tx.amountPaise, { sign: false })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Rows */}
                <div className="sm:hidden divide-y divide-slate-200">
                  {summary.recentTransactions.map((tx) => (
                    <div key={tx._id} className="py-3 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-900">{tx.description || '—'}</p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span>{tx.categoryId?.name || tx.incomeSource || '—'}</span>
                          <span>•</span>
                          <span>{tx.paymentMethod}</span>
                          <span>•</span>
                          <span className="font-mono text-[10px]">{tx.transactionDate}</span>
                        </div>
                      </div>
                      <div className={`text-xs font-bold shrink-0 ${tx.type === 'income' ? 'text-[#6A00F4]' : 'text-slate-900'}`}>
                        {tx.type === 'income' ? '+ ' : '- '}
                        {rupees(tx.amountPaise)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Tiny dependency-free cumulative line chart.
function CumulativeChart({ series }) {
  const width = 460;
  const height = 150;
  const pad = { top: 12, right: 10, bottom: 22, left: 10 };
  const maxVal = Math.max(...series.map((p) => Math.max(p.plannedCumulativePaise, p.actualCumulativePaise)), 1);
  const step = (width - pad.left - pad.right) / Math.max(series.length - 1, 1);
  const y = (v) => height - pad.bottom - (v / maxVal) * (height - pad.top - pad.bottom);
  const px = (i) => pad.left + i * step;
  const line = (key) => series.map((p, i) => `${px(i)},${y(p[key])}`).join(' ');
  const area = `${pad.left},${height - pad.bottom} ${line('actualCumulativePaise')} ${px(series.length - 1)},${height - pad.bottom}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {/* y gridlines */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={pad.left} x2={width - pad.right} y1={y(maxVal * f)} y2={y(maxVal * f)} stroke="#f1f5f9" strokeWidth="1" />
      ))}
      <polygon points={area} fill="#6A00F4" opacity="0.08" />
      <polyline points={line('plannedCumulativePaise')} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5,4" />      <polyline points={line('actualCumulativePaise')} fill="none" stroke="#6A00F4" strokeWidth="2.5" />
      {series.map((p, i) => (
        <circle key={p.date} cx={px(i)} cy={y(p.actualCumulativePaise)} r="2.5" fill="#6A00F4" />
      ))}
      {/* x labels: first / mid / last */}
      {[0, Math.floor(series.length / 2), series.length - 1]
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((i) => (
          <text key={i} x={px(i)} y={height - 6} fontSize="9" textAnchor="middle" fill="#94a3b8">
            {series[i].label}
          </text>
        ))}
    </svg>
  );
}
