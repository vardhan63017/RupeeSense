import React, { useState, useEffect } from 'react';
import { X, ArrowDownCircle, ArrowUpCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import PrimaryButton from '../../components/ui/PrimaryButton';
import SecondaryButton from '../../components/ui/SecondaryButton';

export default function TransactionModal({
  isOpen,
  onClose,
  initialType = 'expense', // 'expense' | 'income'
}) {
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [previewFeedback, setPreviewFeedback] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setAmount('');
      setCategory(initialType === 'expense' ? 'Food' : 'Salary');
      setDate(new Date().toISOString().split('T')[0]);
      setPaymentMethod('UPI');
      setDescription('');
      setError('');
      setPreviewFeedback(null);
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  const expenseCategories = ['Transport', 'Food', 'Snacks', 'Education', 'Bills', 'Personal', 'Other'];
  const incomeSources = ['Salary', 'Allowance', 'Freelance', 'Business', 'Investments', 'Other'];
  const paymentMethods = ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Other'];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setPreviewFeedback(null);

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount in ₹ (Rupees).');
      return;
    }

    if (!category) {
      setError(`Please select a ${type === 'expense' ? 'category' : 'source'}.`);
      return;
    }

    if (!date) {
      setError('Please select a transaction date.');
      return;
    }

    // In Stage 1, this is an interactive frontend preview. We validate inputs and inform the user honestly.
    setPreviewFeedback({
      type,
      amount: parsedAmount,
      category,
      paymentMethod,
      date,
      description: description.trim() || 'No description',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="relative bg-white rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                type === 'expense' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {type === 'expense' ? <ArrowDownCircle className="w-5 h-5" /> : <ArrowUpCircle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {type === 'expense' ? 'Record Expense' : 'Record Income'}
              </h3>
              <p className="text-xs text-slate-500">
                Stage 1 Interactive Form Preview
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type Toggle Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('Food');
                setPreviewFeedback(null);
              }}
              className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                type === 'expense'
                  ? 'bg-white text-rose-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('Salary');
                setPreviewFeedback(null);
              }}
              className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                type === 'income'
                  ? 'bg-white text-[#0F5132] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>Income</span>
            </button>
          </div>

          {/* Amount in INR */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Amount (₹ INR) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold text-sm">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-slate-900 font-semibold text-base outline-none transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Will be saved as integer paise (e.g. ₹60.50 → 6050 paise in database)
            </p>
          </div>

          {/* Category / Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {type === 'expense' ? 'Category' : 'Source'} <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-sm text-slate-800 bg-white outline-none"
              >
                {(type === 'expense' ? expenseCategories : incomeSources).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Method <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-sm text-slate-800 bg-white outline-none"
              >
                {paymentMethods.map((pm) => (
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-sm text-slate-800 bg-white outline-none"
            />
          </div>

          {/* Optional Description */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Metro recharge, grocery basket, lunch"
              maxLength={120}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-sm text-slate-800 outline-none placeholder-slate-400"
            />
          </div>

          {/* Validation Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Honest Stage 1 Preview Confirmation Feedback */}
          {previewFeedback && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0F5132] text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-800 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Form validated successfully (Preview Mode)</span>
              </div>
              <p className="text-slate-600">
                Ready for {previewFeedback.type.toUpperCase()}: ₹{previewFeedback.amount.toLocaleString('en-IN')} via {previewFeedback.paymentMethod} under {previewFeedback.category}.
              </p>
              <p className="text-[11px] text-slate-400 mt-1 italic">
                Note: In Stage 1, no mock database persistence is simulated. Real records will save via Express + MongoDB in Stage 4/5.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <SecondaryButton onClick={onClose}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              type="submit"
              variant={type === 'expense' ? 'danger' : 'primary'}
            >
              Validate & Preview
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}
