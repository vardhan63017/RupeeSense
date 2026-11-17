import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Receipt,
  PlusCircle,
  MinusCircle,
  Trash2,
  Edit2,
  AlertTriangle,
  X,
  CalendarRange,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import ErrorState from '../components/ui/ErrorState';
import { useTransactionModal } from '../app/TransactionContext';
import { api, ApiRequestError } from '../lib/api';
import { rupees } from '../lib/money';

export default function TransactionsPage() {
  const { openExpenseModal, openIncomeModal, openEditModal, closeModal, editingTransaction, dataVersion, bumpDataVersion } =
    useTransactionModal();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const urlMonth = searchParams.get('month') || '';
  const [search, setSearch] = useState(urlSearch);
  const [month, setMonth] = useState(urlMonth);
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedTx, setSelectedTx] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [items, setItems] = useState([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, balance: 0 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Topbar navigation (search box / month picker) drives this page via URL params.
  useEffect(() => {
    setSearch(urlSearch);
    setMonth(urlMonth);
  }, [urlSearch, urlMonth]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (/^\d{4}-\d{2}$/.test(month)) {
        const [y, m] = month.split('-').map(Number);
        const lastDay = new Date(y, m, 0).getDate();
        params.set('from', `${month}-01`);
        params.set('to', `${month}-${String(lastDay).padStart(2, '0')}`);
      }
      params.set('limit', '100');
      api
        .get(`/transactions?${params.toString()}`)
        .then((data) => {
          if (cancelled) return;
          setItems(data.items || []);
          setTotal(data.total || 0);
          // compute totals from fetched page for context strip
          const income = data.items.filter((t) => t.type === 'income').reduce((s, t) => s + t.amountPaise, 0);
          const expense = data.items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amountPaise, 0);
          setTotals({ income, expense, balance: data.balancePaise });
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof ApiRequestError ? err.message : 'Failed to load transactions');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, search ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, typeFilter, month, dataVersion, editingTransaction, confirmDelete]);

  const clearMonth = () => {
    setMonth('');
    if (urlMonth) {
      searchParams.delete('month');
      setSearchParams(searchParams, { replace: true });
    }
  };

  // Reopen detail modal after edits so the user sees fresh values.
  useEffect(() => {
    if (selectedTx && editingTransaction && selectedTx.id === editingTransaction.id) {
      const fresh = items.find((t) => t.id === selectedTx.id);
      if (fresh && fresh !== selectedTx) setSelectedTx(fresh);
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!selectedTx) return;
    setDeleting(true);
    try {
      await api.delete(`/transactions/${selectedTx.id}`);
      setSelectedTx(null);
      setConfirmDelete(false);
      bumpDataVersion();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to delete transaction');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, and review your manual financial records"
        actions={
          <>
            <SecondaryButton icon={MinusCircle} onClick={openExpenseModal}>
              Add Expense
            </SecondaryButton>
            <PrimaryButton icon={PlusCircle} onClick={openIncomeModal}>
              Add Income
            </PrimaryButton>
          </>
        }
      />

      {/* Filter and Search Bar */}
      <div className="bg-surface rounded-card p-4 border border-slate-200 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <svg className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description or source..."
            className="w-full text-xs sm:text-sm pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 outline-none focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {month && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-violet-500/10 text-[#6A00F4] border border-violet-500/30">
              <CalendarRange className="w-3.5 h-3.5" />
              {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(`${month}-15`))}
              <button type="button" onClick={clearMonth} aria-label="Clear month filter" className="hover:text-violet-900">
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
            {[
              ['all', 'All'],
              ['expense', 'Expenses'],
              ['income', 'Income'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTypeFilter(value)}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  typeFilter === value ? 'bg-slate-200 text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={5} />
      ) : error ? (
        <ErrorState title="Could not load transactions" description={error} onRetry={() => bumpDataVersion()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No transactions found"
          description="Your transaction log is empty for the selected filters. Record an expense or income to track your cash flow."
          actionLabel="Add Transaction"
          onAction={openExpenseModal}
        />
      ) : (
        <div className="bg-surface rounded-card border border-slate-200 shadow-subtle overflow-hidden">
          {/* Summary Strip */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/70 flex flex-wrap items-center justify-between text-xs text-slate-700 gap-3">
            <span>
              Showing <strong className="text-slate-900">{items.length}</strong>
              {total > items.length ? ` of ${total}` : ''} transactions
            </span>
            <div className="flex items-center gap-4">
              <span>
                Total In: <strong className="text-[#6A00F4] font-semibold">{rupees(totals.income)}</strong>
              </span>
              <span>
                Total Out: <strong className="text-rose-600 font-semibold">{rupees(totals.expense)}</strong>
              </span>
              <span>
                Net Balance: <strong className="text-slate-900 font-semibold">{rupees(totals.balance)}</strong>
              </span>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/70 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-5 font-mono text-[11px] text-slate-500">{tx.transactionDate}</td>
                    <td className="py-3.5 px-3 font-medium text-slate-900">{tx.description || '—'}</td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 group-hover:bg-surface border border-slate-200/80">
                        {tx.categoryName || tx.incomeSource || '—'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">{tx.paymentMethod}</td>
                    <td className={`py-3.5 px-3 text-right font-semibold ${tx.type === 'income' ? 'text-[#6A00F4]' : 'text-slate-900'}`}>
                      {tx.type === 'income' ? '+ ' : '- '}
                      {rupees(tx.amountPaise)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        title="Edit transaction"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(tx);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#6A00F4] hover:bg-slate-100 transition-colors mr-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete transaction"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTx(tx);
                          setConfirmDelete(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card View */}
          <div className="sm:hidden divide-y divide-slate-200">
            {items.map((tx) => (
              <div key={tx.id} onClick={() => setSelectedTx(tx)} className="p-4 flex items-center justify-between gap-3 active:bg-slate-50">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-900">{tx.description || '—'}</p>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-medium">
                      {tx.categoryName || tx.incomeSource || '—'}
                    </span>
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
        </div>
      )}

      {/* Detail Modal */}
      {selectedTx && !confirmDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Transaction Details</h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="text-xs font-medium text-slate-500 hover:text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-700">
              {[
                ['Description', selectedTx.description || '—'],
                ['Amount', rupees(selectedTx.amountPaise)],
                ['Category / Source', selectedTx.categoryName || selectedTx.incomeSource || '—'],
                ['Payment Method', selectedTx.paymentMethod],
                ['Date', selectedTx.transactionDate],
                ['Source', selectedTx.source || 'manual'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">{label}:</span>
                  <span className="font-medium text-slate-900 text-right">{value}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton
                size="sm"
                onClick={() => {
                  const tx = selectedTx;
                  setSelectedTx(null);
                  openEditModal(tx);
                }}
              >
                Edit
              </SecondaryButton>
              <SecondaryButton
                size="sm"
                variant="outline"
                onClick={() => setConfirmDelete(true)}
                className="text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
              >
                Delete
              </SecondaryButton>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {selectedTx && confirmDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-sm p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Delete this transaction?</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Your balance and budget totals will be recalculated immediately. Deleting affects{' '}
                  {selectedTx.type === 'income' ? '+ ' : '- '}
                  {rupees(selectedTx.amountPaise)}.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/70">
              <SecondaryButton size="sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </SecondaryButton>
              <SecondaryButton size="sm" onClick={handleDelete} className="bg-rose-600 border-rose-600 text-white hover:bg-rose-700">
                {deleting ? 'Deleting…' : 'Delete'}
              </SecondaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
