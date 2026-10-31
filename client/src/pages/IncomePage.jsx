import React, { useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  PlusCircle,
  Building2,
  Layers,
  Sparkles,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import EmptyState from '../components/ui/EmptyState';
import { useTransactionModal } from '../app/TransactionContext';

export default function IncomePage() {
  const { openIncomeModal } = useTransactionModal();
  const [viewMode, setViewMode] = useState('fixture'); // 'fixture' | 'empty'

  const sampleIncomeRecords = [
    {
      id: 'inc_1',
      source: 'Salary Allowance',
      amount: 15000,
      paymentMethod: 'Bank Transfer',
      date: '2026-10-01',
      frequency: 'Monthly Recurring',
      status: 'Received',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Income Management"
        subtitle="Track income streams, salaries, allowances, and inflows"
        actions={
          <>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'fixture' ? 'empty' : 'fixture')}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium transition-colors flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Preview: {viewMode === 'fixture' ? 'Sample Data' : 'Empty State'}</span>
            </button>
            <PrimaryButton
              icon={PlusCircle}
              onClick={openIncomeModal}
            >
              Add Income
            </PrimaryButton>
          </>
        }
      />

      {viewMode === 'empty' ? (
        <EmptyState
          icon={Wallet}
          title="No income records registered"
          description="Log your primary salary, freelance earnings, or monthly allowances to maintain an accurate cash flow balance."
          actionLabel="Record First Income"
          onAction={openIncomeModal}
        />
      ) : (
        <>
          {/* Income Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="October Total Income"
              value="₹15,000.00"
              subtitle="1 Inflow transaction"
              icon={ArrowUpRight}
              variant="income"
              isFixture={true}
            />
            <StatCard
              title="Primary Source"
              value="Salary"
              subtitle="100% of October total"
              icon={Building2}
              variant="default"
              isFixture={true}
            />
            <StatCard
              title="Recurring Income"
              value="₹15,000.00"
              subtitle="Predictable monthly allowance"
              icon={Sparkles}
              variant="savings"
              isFixture={true}
            />
          </div>

          {/* Income Source Breakdown & History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartCard
              title="Income Sources Breakdown"
              subtitle="Distribution by revenue channel"
              className="lg:col-span-1"
              isFixture={true}
            >
              <div className="w-full py-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-700">Salary Allowance</span>
                  <span className="font-semibold text-slate-900">₹15,000.00 (100%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-[#0F5132] w-full" />
                </div>
                <div className="pt-2 text-[11px] text-slate-400">
                  Other sources (Freelance, Business, Allowance) can be assigned on new records.
                </div>
              </div>
            </ChartCard>

            <div className="lg:col-span-2 bg-white rounded-card p-5 border border-slate-200/90 shadow-subtle flex flex-col justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight mb-1">
                  Income History
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Saved verified income transactions for the current period
                </p>

                <div className="divide-y divide-slate-100">
                  {sampleIncomeRecords.map((inc) => (
                    <div key={inc.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                          ₹
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{inc.source}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span>{inc.paymentMethod}</span>
                            <span>•</span>
                            <span className="text-emerald-700 font-medium">{inc.frequency}</span>
                            <span>•</span>
                            <span className="font-mono text-[10px]">{inc.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-emerald-700">
                          + ₹{inc.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="block text-[10px] font-medium text-slate-400">
                          {inc.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <PrimaryButton size="sm" onClick={openIncomeModal} icon={PlusCircle}>
                  Add Another Income
                </PrimaryButton>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
