import React, { useState, useEffect } from 'react';
import { X, ArrowDownCircle, ArrowUpCircle, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import PrimaryButton from '../../components/ui/PrimaryButton';
import SecondaryButton from '../../components/ui/SecondaryButton';
import { api, ApiRequestError } from '../../lib/api';
import { useTransactionModal } from '../../app/TransactionContext';
import { formatInputDate } from '../../lib/money';

const INCOME_SOURCES = ['Salary', 'Allowance', 'Freelance', 'Business', 'Investments', 'Other'];
const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Other'];

export default function TransactionModal({ isOpen, onClose, initialType = 'expense' }) {
  const { editingTransaction: editing, bumpDataVersion } = useTransactionModal();
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => formatInputDate(new Date()));
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [description, setDescription] = useState('');
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedNote, setSavedNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSavedNote('');
    setSubmitting(false);
    if (editing) {
      setType(editing.type);
      setAmount((editing.amountPaise / 100).toString());
      setCategory(editing.type === 'expense' ? editing.categoryId : editing.incomeSource || 'Other');
      setDate(editing.transactionDate);
      setPaymentMethod(editing.paymentMethod || 'UPI');
      setDescription(editing.description || '');
    } else {
      setType(initialType);
      setAmount('');
      setCategory(initialType === 'expense' ? '' : 'Salary');
      setDate(formatInputDate(new Date()));
      setPaymentMethod('UPI');
      setDescription('');
    }
  }, [isOpen, initialType, editing]);

  // Load active expense categories from the backend.
  useEffect(() => {
    let cancelled = false;
    if (isOpen) {
      api
        .get('/categories')
        .then((data) => {
          if (!cancelled) setExpenseCategories(data.categories || []);
        })
        .catch(() => {
          if (!cancelled) setExpenseCategories([]);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const categoryOptions =
    type === 'expense' ? expenseCategories.filter((c) => !c.isArchived) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedNote('');

    const parsedAmount = parseFloat(amount);
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount in ₹ (Rupees).');
      return;
    }
    if (!category) {
      setError(type === 'expense' ? 'Please select a category.' : 'Please select an income source.');
      return;
    }
    if (!date) {
      setError('Please select a transaction date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount: parsedAmount,
        paymentMethod,
        date: undefined,
        transactionDate: date,
        description: description.trim(),
      };
      if (type === 'expense') payload.categoryId = category;
      else payload.incomeSource = category;

      if (editing) {
        await api.patch(`/transactions/${editing.id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      bumpDataVersion();
      setSavedNote(
        editing
          ? 'Transaction updated. All totals were recalculated.'
          : `Saved ${type === 'expense' ? 'expense' : 'income'} of ₹${parsedAmount.toFixed(2)}. Balance and daily plan updated.`,
      );
      setTimeout(() => {
        setSavedNote('');
        onClose?.();
      }, 900);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not save the transaction. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="relative bg-surface rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                type === 'expense' ? 'bg-rose-500/15 text-rose-600' : 'bg-violet-500/15 text-[#6A00F4]'
              }`}
            >
              {type === 'expense' ? <ArrowDownCircle className="w-5 h-5" /> : <ArrowUpCircle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Transaction' : type === 'expense' ? 'Record Expense' : 'Record Income'}
              </h3>
              <p className="text-xs text-slate-500">
                {editing ? 'Changes recalculate your balance and budget' : 'Saved to your ledger in integer paise'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-500 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {/* Type Toggle Tabs (disabled while editing: type change not supported) */}
          <div className={`grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-semibold ${editing ? 'opacity-60' : ''}`}>
            {(['expense', 'income']).map((t) => (
              <button
                key={t}
                type="button"
                disabled={Boolean(editing)}
                onClick={() => {
                  setType(t);
                  setCategory(t === 'expense' ? (categoryOptions?.[0]?.id || '') : 'Salary');
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  type === t
                    ? t === 'expense'
                      ? 'bg-surface text-rose-600 shadow-xs'
                      : 'bg-surface text-[#6A00F4] shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {t === 'expense' ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                <span>{t === 'expense' ? 'Expense' : 'Income'}</span>
              </button>
            ))}
          </div>

          {/* Amount in INR */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Amount (₹ INR) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-500 font-semibold text-sm">₹</span>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-slate-900 font-semibold text-base outline-none transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Saved as integer paise (e.g. ₹60.50 → 6050 paise)
            </p>
          </div>

          {/* Category / Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {type === 'expense' ? 'Category' : 'Source'} <span className="text-rose-500">*</span>
              </label>
              {type === 'expense' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-800 bg-surface outline-none"
                >
                  <option value="">Select category…</option>
                  {(categoryOptions || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-800 bg-surface outline-none"
                >
                  {INCOME_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Method <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-800 bg-surface outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transaction Date */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Transaction Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-800 bg-surface outline-none"
            />
          </div>

          {/* Optional Description */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description <span className="text-slate-500 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Metro recharge, grocery basket, lunch"
              maxLength={120}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          {/* Validation Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Saved Confirmation */}
          {savedNote && (
            <div className="p-3.5 rounded-xl bg-violet-500/10 border border-violet-500/30 text-[#6A00F4] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{savedNote}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200/70">
            <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting} variant={type === 'expense' ? 'danger' : 'primary'}>
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving…
                </span>
              ) : editing ? (
                'Save Changes'
              ) : (
                `Save ${type === 'expense' ? 'Expense' : 'Income'}`
              )}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}
