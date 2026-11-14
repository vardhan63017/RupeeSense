import React, { useEffect, useState } from 'react';
import { Wallet, ArrowUpRight, PlusCircle, Building2, Sparkles } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import StatCard from '../components/ui/StatCard';
import ChartCard from '../components/ui/ChartCard';
import EmptyState from '../components/ui/EmptyState';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import ErrorState from '../components/ui/ErrorState';
import { useTransactionModal } from '../app/TransactionContext';
import { api, ApiRequestError } from '../lib/api';
import { rupees } from '../lib/money';

export default function IncomePage() {
  const { openIncomeModal, dataVersion } = useTransactionModal();
  const [records, setRecords] = useState([]);
  const [bySource, setBySource] = useState([]);
  const [cycleIncomePaise, setCycleIncomePaise] = useState(0);
  const [balancePaise, setBalancePaise] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cycleLabel, setCycleLabel] = useState('this cycle');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      api.get('/transactions?type=income&limit=100'),
      api.get('/dashboard/summary'),
    ])
      .then(([txns, summary]) => {
        if (cancelled) return;
        setRecords(txns.items || []);
        setBalancePaise(summary.balancePaise || 0);
        const b = summary.breakdown?.items ?? [];
        // incomes breakdown comes from /dashboard/breakdown — fall back to client derivation
        const srcTotals = {};
        (txns.items || []).forEach((t) => {
          const key = t.incomeSource || 'Other';
          srcTotals[key] = (srcTotals[key] || 0) + t.amountPaise;
        });
        const sources = Object.entries(srcTotals).map(([name, totalPaise]) => ({
          name,
          totalPaise,
          share: cycleIncomePaise > 0 ? Math.round((totalPaise / cycleIncomePaise) * 10) / 10 : 100,
        }));
        setBySource(sources);
        const cycleIncome = summary.cycle ? summary.cycle.incomePaise : summary.totalIncomePaise;
        setCycleIncomePaise(cycleIncome);
        setCycleLabel(summary.cycle ? `this cycle (from ${summary.cycle.cycleStartDate})` : 'all time');
        // recompute share with real window totals
        setBySource(
          Object.entries(srcTotals).map(([name, totalPaise]) => ({
            name,
            totalPaise,
            share: cycleIncome > 0 ? Math.round((totalPaise / cycleIncome) * 1000) / 10 : 100,
          })),
        );
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiRequestError ? err.message : 'Failed to load income records');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  const primarySource = bySource[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Income Management"
        subtitle="Track income streams, salaries, allowances, and inflows"
        actions={
          <PrimaryButton icon={PlusCircle} onClick={openIncomeModal}>
            Add Income
          </PrimaryButton>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
          </div>
          <LoadingSkeleton variant="table" />
        </div>
      ) : error ? (
        <ErrorState title="Could not load income" description={error} onRetry={() => setRecords([])} />
      ) : records.length === 0 ? (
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
              title={`Income ${cycleLabel}`}
              value={rupees(cycleIncomePaise)}
              subtitle={`${records.length} inflow transaction${records.length === 1 ? '' : 's'}`}
              icon={ArrowUpRight}
              variant="income"
            />
            <StatCard
              title="Primary Source"
              value={primarySource ? primarySource.name : '—'}
              subtitle={primarySource ? `${primarySource.share}% recorded` : 'No income yet'}
              icon={Building2}
              variant="default"
            />
            <StatCard
              title="Net Balance"
              value={rupees(balancePaise)}
              subtitle="After expenses, all time"
              icon={Sparkles}
              variant="savings"
            />
          </div>

          {/* Income Source Breakdown & History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartCard
              title="Income Sources Breakdown"
              subtitle="Distribution by revenue channel"
              className="lg:col-span-1"
            >
              <div className="w-full py-4 space-y-3">
                {bySource.length === 0 && <p className="text-xs text-slate-500 text-center py-6">No income recorded.</p>}
                {bySource.map((src) => (
                  <React.Fragment key={src.name}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-medium text-slate-700">{src.name}</span>
                      <span className="font-semibold text-slate-900">
                        {rupees(src.totalPaise)} ({src.share}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-[#6A00F4]" style={{ width: `${Math.min(src.share, 100)}%` }} />
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </ChartCard>

            <div className="lg:col-span-2 bg-surface rounded-card p-5 border border-slate-200 shadow-subtle flex flex-col justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight mb-1">Income History</h3>
                <p className="text-xs text-slate-500 mb-4">Saved income transactions, newest first</p>

                <div className="divide-y divide-slate-200">
                  {records.map((inc) => (
                    <div key={inc.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-[#6A00F4] flex items-center justify-center font-bold text-xs">₹</div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{inc.incomeSource || 'Other'}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span>{inc.paymentMethod}</span>
                            <span>•</span>
                            <span className="font-mono text-[10px]">{inc.transactionDate}</span>
                          </div>
                          {inc.description && <p className="text-[11px] text-slate-500 mt-0.5">{inc.description}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-[#6A00F4]">+ {rupees(inc.amountPaise)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200/70 flex justify-end">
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
