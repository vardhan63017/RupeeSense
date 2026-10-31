import mongoose from 'mongoose';
import { PAYMENT_METHODS, TRANSACTION_TYPES, INCOME_SOURCES } from '../config/constants.js';

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, enum: TRANSACTION_TYPES },
    // Money is stored as a positive integer of paise. +/- direction comes from `type`.
    amountPaise: { type: Number, required: true, min: 1, validate: Number.isInteger },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    incomeSource: { type: String, enum: INCOME_SOURCES, default: null },
    description: { type: String, trim: true, default: '', maxlength: 120 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'UPI' },
    // Plain 'YYYY-MM-DD' string in the user's timezone: groups and sorts safely.
    transactionDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    source: { type: String, default: 'manual', enum: ['manual'] },
  },
  { timestamps: true },
);

transactionSchema.index({ userId: 1, transactionDate: -1 });
transactionSchema.index({ userId: 1, type: 1, transactionDate: -1 });

transactionSchema.pre('validate', function coerceRefs(next) {
  if (this.type === 'expense') {
    if (!this.categoryId) {
      this.invalidate('categoryId', 'categoryId is required for expense transactions');
    }
    this.incomeSource = undefined;
  } else {
    if (!this.incomeSource) {
      this.invalidate('incomeSource', 'incomeSource is required for income transactions');
    }
    this.categoryId = undefined;
  }
  next();
});

export const Transaction = mongoose.model('Transaction', transactionSchema);
