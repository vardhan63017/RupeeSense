import React, { useState } from 'react';
import {
  Receipt,
  Search,
  Filter,
  PlusCircle,
  MinusCircle,
  Calendar,
  Layers,
  ArrowUpDown,
  Tag,
  CreditCard,
  CheckCircle2,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';
import { useTransactionModal } from '../app/TransactionContext';
import { fixtureRecentTransactions } from '../features/dashboard/dashboardFixtures';

export default function TransactionsPage() {
  const { openExpenseModal, openIncomeModal } = useTransactionModal();
  const [viewMode, setViewMode] = useState('fixture'); // 'fixture' | 'empty'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [selectedTx, setSelectedTx] = useState(null);

  const filtered = fixtureRecentTransactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (search && !tx.description.toLowerCase().includes(search.toLowerCase()) && !tx.category.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, and review your manual financial records"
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
            <SecondaryButton
              icon={MinusCircle}
              onClick={openExpenseModal}
            >
              Add Expense
            </SecondaryButton>
            <PrimaryButton
              icon={PlusCircle}
              onClick={openIncomeModal}
            >
              Add Income
            </PrimaryButton>
          </>
        }
      />

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card p-4 border border-slate-200/90 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description or category..."
            className="w-full text-xs sm:text-sm pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 outline-none focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Type Filter */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('expense')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'expense' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expenses
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('income')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'income' ? 'bg-white text-[#0F5132] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>This Month</span>
          </div>
        </div>
      </div>

      {viewMode === 'empty' ? (
        <EmptyState
          icon={Receipt}
          title="No transactions found"
          description="Your transaction log is empty for the selected filters. Record an expense or income to track your cash flow."
          actionLabel="Add Transaction"
          onAction={openExpenseModal}
        />
      ) : (
        /* Transactions Table / List */
        <div className="bg-white rounded-card border border-slate-200/90 shadow-subtle overflow-hidden">
          {/* Summary Strip */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-3">
            <span>
              Showing <strong className="text-slate-900">{filtered.length}</strong> transactions
            </span>
            <div className="flex items-center gap-4">
              <span>Total In: <strong className="text-emerald-700 font-semibold">₹15,000.00</strong></span>
              <span>Total Out: <strong className="text-rose-700 font-semibold">₹160.00</strong></span>
              <span>Net: <strong className="text-slate-900 font-semibold">₹14,840.00</strong></span>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-5 font-mono text-[11px] text-slate-500">
                      {tx.date}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-900">
                      {tx.description}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 group-hover:bg-white border border-slate-200/60">
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">
                      {tx.paymentMethod}
                    </td>
                    <td className={`py-3.5 px-3 text-right font-semibold ${
                      tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                    }`}>
                      {tx.type === 'income' ? '+ ' : '- '}
                      ₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTx(tx);
                        }}
                        className="text-[11px] font-semibold text-[#0F5132] hover:underline"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card View */}
          <div className="sm:hidden divide-y divide-slate-100">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                onClick={() => setSelectedTx(tx)}
                className="p-4 flex items-center justify-between gap-3 active:bg-slate-50"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-900">{tx.description}</p>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-medium">
                      {tx.category}
                    </span>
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
      )}

      {/* Detail Slideout Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Transaction Details</h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Description:</span>
                <span className="font-semibold text-slate-900">{selectedTx.description}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Amount:</span>
                <span className="font-bold text-slate-900">₹{selectedTx.amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Category/Source:</span>
                <span className="font-medium text-slate-800">{selectedTx.category}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Payment Method:</span>
                <span>{selectedTx.paymentMethod}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Date:</span>
                <span className="font-mono">{selectedTx.date}</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-500">
              Editing and deletion will connect to Express + MongoDB in Stage 4/5.
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton size="sm" onClick={() => setSelectedTx(null)}>
                Dismiss
              </SecondaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
