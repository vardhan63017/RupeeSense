import React, { useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  PlusCircle,
  MinusCircle,
  Sparkles,
  ArrowRight,
  Info,
  Calendar,
  Layers,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';
import { useTransactionModal } from '../app/TransactionContext';
import {
  fixtureMetrics,
  fixtureRecentTransactions,
  fixtureCategoryBreakdown,
} from '../features/dashboard/dashboardFixtures';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { openExpenseModal, openIncomeModal } = useTransactionModal();

  // Mode toggle to demonstrate both empty state and populated state per prompt requirements
  const [viewMode, setViewMode] = useState('fixture'); // 'fixture' | 'empty'

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'full',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Good afternoon, Shanmuka"
        subtitle={`Personal financial overview • ${formattedDate}`}
        badge="Phase 1 Foundation"
        actions={
          <>
            {/* Toggle button to preview empty vs populated state */}
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'fixture' ? 'empty' : 'fixture')}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium transition-colors flex items-center gap-1.5"
              title="Toggle to view empty state vs sample fixture"
            >
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Preview: {viewMode === 'fixture' ? 'Sample Data' : 'Clean Empty State'}</span>
            </button>

            <SecondaryButton
              icon={MinusCircle}
              onClick={openExpenseModal}
              title="Record expense"
            >
              Add Expense
            </SecondaryButton>
            <PrimaryButton
              icon={PlusCircle}
              onClick={openIncomeModal}
              title="Record income"
            >
              Add Income
            </PrimaryButton>
          </>
        }
      />

      {/* Dev preview alert badge */}
      {viewMode === 'fixture' && (
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Sample Preview Active:</strong> The figures below are design fixtures for Stage 1 layout verification. No mock persistence is applied.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('empty')}
            className="text-amber-800 underline font-medium hover:text-amber-950 shrink-0"
          >
            Switch to Empty View
          </button>
        </div>
      )}

      {viewMode === 'empty' ? (
        /* Empty State */
        <EmptyState
          icon={Wallet}
          title="No financial transactions recorded yet"
          description="RupeeSense tracks your income, expense categories, and daily transactions with zero guess-work. Add your first record to begin."
          actionLabel="Add First Income"
          onAction={openIncomeModal}
          secondaryActionLabel="Record Expense"
          onSecondaryAction={openExpenseModal}
        />
      ) : (
        /* Populated Stage 1 Fixture Preview */
        <>
          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Available Balance"
              value={`₹${(fixtureMetrics.availableBalancePaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              subtitle="Computed from deterministic entries"
              icon={Wallet}
              variant="savings"
              badge="INR"
              isFixture={true}
            />

            <StatCard
              title="Total Income"
              value={`₹${(fixtureMetrics.totalIncomePaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              trend="+100%"
              trendDirection="up"
              trendLabel="this month"
              icon={ArrowUpRight}
              variant="income"
              isFixture={true}
            />

            <StatCard
              title="Total Expenses"
              value={`₹${(fixtureMetrics.totalExpensesPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
              trend="₹160.00"
              trendDirection="down"
              trendLabel="total spent"
              icon={ArrowDownRight}
              variant="expense"
              isFixture={true}
            />

            <StatCard
              title="Savings Rate"
              value={`${fixtureMetrics.savingsRatePercent}%`}
              subtitle="Cash flow retention"
              icon={Percent}
              variant="default"
              isFixture={true}
            />
          </div>

          {/* AI Insight Preview Panel */}
          <div className="rounded-card p-5 bg-gradient-to-r from-emerald-950 via-[#0F5132] to-[#064E3B] text-white shadow-card relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 transform skew-x-12 pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-semibold tracking-wider uppercase text-emerald-200">
                    AI Money Assistant Preview
                  </span>
                </div>
                <h3 className="text-base font-semibold tracking-tight">
                  Transport accounts for 50.0% of your expenses this month
                </h3>
                <p className="text-xs text-emerald-100/90 leading-relaxed">
                  Total spending is ₹160.00 across 3 categories (Transport, Food, Snacks). Your net cash flow remains positive at ₹14,840.00.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl bg-white text-[#0F5132] hover:bg-emerald-50 transition-colors shadow-sm shrink-0"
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
              subtitle="Spending share across active categories"
              isFixture={true}
              action={
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="text-xs text-[#0F5132] font-semibold hover:underline"
                >
                  Manage Categories
                </button>
              }
            >
              <div className="w-full py-2 space-y-3.5">
                {fixtureCategoryBreakdown.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.category}</span>
                      <span className="font-semibold text-slate-900">
                        ₹{item.amount.toFixed(2)}{' '}
                        <span className="text-slate-400 font-normal">({item.percentage}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-slate-400 text-center pt-2">
                  Full interactive SVG/Recharts visualisations will activate in Stage 2.
                </p>
              </div>
            </ChartCard>

            {/* Income vs Expense Monthly Trend */}
            <ChartCard
              title="Monthly Cash Flow Overview"
              subtitle="Income vs Expense comparison"
              isFixture={true}
              action={
                <button
                  type="button"
                  onClick={() => navigate('/analytics')}
                  className="text-xs text-[#0F5132] font-semibold hover:underline"
                >
                  Deep Analytics
                </button>
              }
            >
              <div className="w-full py-4 text-center space-y-4">
                <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                      Income Inflow
                    </p>
                    <p className="text-lg font-bold text-emerald-700 mt-1">₹15,000</p>
                    <p className="text-[10px] text-emerald-600 mt-0.5">1 Transaction</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-100">
                    <p className="text-[11px] font-semibold text-rose-800 uppercase tracking-wider">
                      Expense Outflow
                    </p>
                    <p className="text-lg font-bold text-rose-700 mt-1">₹160</p>
                    <p className="text-[10px] text-rose-600 mt-0.5">3 Transactions</p>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-500">
                  Net retained cash flow: <strong className="text-slate-900">₹14,840.00</strong>
                </div>
              </div>
            </ChartCard>
          </div>

          {/* Recent Transactions List */}
          <div className="bg-white rounded-card p-5 border border-slate-200/90 shadow-subtle">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight">
                  Recent Transactions
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest recorded income and expenses
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                className="text-xs text-[#0F5132] font-semibold hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="pb-3 pl-1">Date</th>
                    <th className="pb-3">Description</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Method</th>
                    <th className="pb-3 text-right pr-1">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fixtureRecentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-1 text-slate-500 font-mono text-[11px]">
                        {tx.date}
                      </td>
                      <td className="py-3 font-medium text-slate-900">
                        {tx.description}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">
                        {tx.paymentMethod}
                      </td>
                      <td className={`py-3 text-right pr-1 font-semibold ${
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                      }`}>
                        {tx.type === 'income' ? '+ ' : '- '}
                        ₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Rows */}
            <div className="sm:hidden divide-y divide-slate-100">
              {fixtureRecentTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-900">{tx.description}</p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{tx.category}</span>
                      <span>•</span>
                      <span>{tx.paymentMethod}</span>
                      <span>•</span>
                      <span className="font-mono text-[10px]">{tx.date}</span>
                    </div>
                  </div>
                  <div className={`text-xs font-bold shrink-0 ${
                    tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                  }`}>
                    {tx.type === 'income' ? '+ ' : '- '}
                    ₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
