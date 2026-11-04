import React, { useEffect, useState } from 'react';
import { ArrowDownRight, CalendarRange, TrendingDown, TrendingUp, Layers } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import ErrorState from '../components/ui/ErrorState';
import { api, ApiRequestError } from '../lib/api';
import { rupees } from '../lib/money';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get('/dashboard/breakdown')
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiRequestError ? err.message : 'Failed to load analytics');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" subtitle="Focused, meaningful spending analytics" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" subtitle="Focused, meaningful spending analytics" />
        <ErrorState title="Could not load analytics" description={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  const change = data.weeklyComparison.changePaise;
  const maxWeek = Math.max(...data.weekSeries.map((d) => d.spentPaise), 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Focused, meaningful spending analytics"
        badge="MVP"
      />

      {/* Week comparison cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Last 7 Days Spend"
          value={rupees(data.weeklyComparison.thisWeek.totalPaise)}
          subtitle={`From ${data.weeklyComparison.thisWeek.from}`}
          icon={ArrowDownRight}
          variant="expense"
        />
        <StatCard
          title="Previous 7 Days"
          value={rupees(data.weeklyComparison.lastWeek.totalPaise)}
          subtitle={`From ${data.weeklyComparison.lastWeek.from}`}
          icon={CalendarRange}
          variant="default"
        />
        <StatCard
          title="Week-over-Week"
          value={change === 0 ? 'No change' : rupees(Math.abs(change), { sign: change < 0 })}
          subtitle={change === 0 ? 'Spending identical' : change < 0 ? 'You spent less than last week' : 'You spent more than last week'}
          icon={change < 0 ? TrendingDown : TrendingUp}
          variant={change <= 0 ? 'savings' : 'expense'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily spending, last 7 days */}
        <ChartCard title="Daily Spending" subtitle="Expense total for each of the last 7 days">
          <div className="w-full py-2 flex items-end gap-2 h-40">
            {data.weekSeries.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className="w-full max-w-10 rounded-t-lg bg-[#0F5132] transition-all"
                  style={{ height: `${Math.max((d.spentPaise / maxWeek) * 100, d.spentPaise > 0 ? 4 : 0)}%` , minHeight: d.spentPaise > 0 ? '4px' : '2px', opacity: d.spentPaise > 0 ? 1 : 0.15 }}
                />
                <span className="text-[10px] text-slate-400 font-mono">{d.label}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        {/* Week comparison list */}
        <ChartCard title="Weekly Comparison" subtitle="Your last 7 days vs the 7 days before, by category">
          <div className="w-full py-2 space-y-4">
            <WeeklyList label="This week" bucket={data.weeklyComparison.thisWeek} color="#0F5132" />
            <WeeklyList label="Previous week" bucket={data.weeklyComparison.lastWeek} color="#94a3b8" />
            {data.expenses.items.length === 0 && (
              <p className="text-[11px] text-slate-400 pt-1">No expenses recorded this period yet.</p>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Cycle expenses by category */}
      <ChartCard
        title="Expenses by Category"
        subtitle="Current period in focus"
      >
        <div className="w-full py-2 space-y-3">
          {data.expenses.items.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No expenses recorded yet.</p>}
          {data.expenses.items.map((item) => (
            <div key={item.categoryId || item.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{item.name}</span>
                <span className="font-semibold text-slate-900">
                  {rupees(item.totalPaise)} <span className="text-slate-400 font-normal">({item.share}%)</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${item.share}%`, backgroundColor: item.color }} />
              </div>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

function WeeklyList({ label, bucket, color }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label} ({bucket.from} → {bucket.to})
        </span>
        <span className="text-xs font-bold text-slate-900">{rupees(bucket.totalPaise)}</span>
      </div>
      {bucket.items.length === 0 ? (
        <p className="text-[11px] text-slate-400 pl-0.5">No spending recorded</p>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {bucket.items.map((i) => (
            <span key={i.name} className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: color }} />
              {i.name}: {rupees(i.totalPaise)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
