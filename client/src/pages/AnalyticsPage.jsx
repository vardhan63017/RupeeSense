import React, { useState } from 'react';
import {
  PieChart,
  TrendingUp,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Scale,
  Percent,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import EmptyState from '../components/ui/EmptyState';
import { useTransactionModal } from '../app/TransactionContext';

export default function AnalyticsPage() {
  const { openExpenseModal } = useTransactionModal();
  const [viewMode, setViewMode] = useState('fixture'); // 'fixture' | 'empty'
  const [period, setPeriod] = useState('month'); // 'week' | 'month' | 'quarter' | 'year'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Analytics & Trends"
        subtitle="Visual insights into your income, expenses, and savings rate"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'fixture' ? 'empty' : 'fixture')}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium transition-colors flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Preview: {viewMode === 'fixture' ? 'Sample Data' : 'Empty State'}</span>
            </button>

            {/* Period selector */}
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
              {['week', 'month', 'quarter', 'year'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    period === p ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {viewMode === 'empty' ? (
        <EmptyState
          icon={PieChart}
          title="No analytics data available"
          description="Analytics and spending trends require recorded transactions. Add income or expenses to generate charts."
          actionLabel="Record Expense"
          onAction={openExpenseModal}
        />
      ) : (
        <>
          {/* Top Analytics Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Net Cash Flow"
              value="+₹14,840.00"
              subtitle="Income exceeds expense"
              icon={Scale}
              variant="savings"
              isFixture={true}
            />
            <StatCard
              title="Savings Retention"
              value="98.9%"
              trend="+4.2%"
              trendDirection="up"
              trendLabel="vs previous cycle"
              icon={Percent}
              variant="default"
              isFixture={true}
            />
            <StatCard
              title="Top Expense Sector"
              value="Transport"
              subtitle="₹80.00 (50.0% of outgo)"
              icon={ArrowDownRight}
              variant="expense"
              isFixture={true}
            />
            <StatCard
              title="Daily Expense Average"
              value="₹5.16"
              subtitle="Over 31 calendar days"
              icon={TrendingUp}
              variant="default"
              isFixture={true}
            />
          </div>

          {/* Analytics Chart Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <ChartCard
              title="Category Spending Distribution"
              subtitle="Share of overall outgo across 3 active categories"
              isFixture={true}
            >
              <div className="w-full py-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0F5132]" />
                      Transport (bus, metro)
                    </span>
                    <span className="font-semibold text-slate-900">₹80.00 (50.0%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#0F5132] rounded-full w-1/2" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      Food (lunch, groceries)
                    </span>
                    <span className="font-semibold text-slate-900">₹60.00 (37.5%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full w-[37.5%]" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                      Snacks (tea, coffee)
                    </span>
                    <span className="font-semibold text-slate-900">₹20.00 (12.5%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-orange-600 rounded-full w-[12.5%]" />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 text-center pt-2">
                  Recharts interactive tooltips and SVG donuts will be connected in Stage 2.
                </p>
              </div>
            </ChartCard>

            {/* Inflow vs Outflow Comparison */}
            <ChartCard
              title="Period Inflow vs Outflow"
              subtitle="Deterministic comparison for October 2026"
              isFixture={true}
            >
              <div className="w-full py-4 space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Total Income Inflow:</span>
                    <span className="font-bold text-emerald-700">₹15,000.00</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Total Expense Outflow:</span>
                    <span className="font-bold text-rose-700">₹160.00</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-800">Net Retained Balance:</span>
                    <span className="text-[#0F5132] font-bold">₹14,840.00</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 text-center">
                  All monetary arithmetic performed using exact integer paise units.
                </div>
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
