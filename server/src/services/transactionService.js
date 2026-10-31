import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Category } from '../models/Category.js';
import { ApiError } from '../utils/apiError.js';
import { INCOME_SOURCES, PAYMENT_METHODS } from '../config/constants.js';
import { localDateString, parseLocalDate } from '../utils/time.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Reads the amount from exactly one of: amountPaise (integer paise) or amount (rupees, converted to paise).
function extractAmountPaise(body) {
  const hasRupees = body.amount !== undefined;
  const hasPaise = body.amountPaise !== undefined;
  if (hasRupees && hasPaise) {
    throw new ApiError(400, 'INVALID_AMOUNT', 'Send either amount (rupees) or amountPaise (integer paise), not both');
  }
  if (!hasRupees && !hasPaise) {
    throw new ApiError(400, 'INVALID_AMOUNT', 'Amount is required (amount in rupees or amountPaise as integer paise)');
  }
  if (hasPaise) {
    const n = body.amountPaise;
    if (!Number.isInteger(n) || n <= 0) {
      throw new ApiError(400, 'INVALID_AMOUNT', 'amountPaise must be a positive integer (paise)');
    }
    return n;
  }
  const n = typeof body.amount === 'string' ? Number(body.amount) : body.amount;
  if (!Number.isFinite(n)) {
    throw new ApiError(400, 'INVALID_AMOUNT', 'amount must be a number');
  }
  if (n <= 0) {
    throw new ApiError(400, 'INVALID_AMOUNT', 'amount must be greater than zero');
  }
  const paise = Math.round(n * 100);
  if (!Number.isSafeInteger(paise)) {
    throw new ApiError(400, 'INVALID_AMOUNT', 'amount is too large');
  }
  return paise;
}

function normalizeDate(input, timezone) {
  if (!input) return localDateString(new Date(), timezone);
  if (typeof input !== 'string' || !DATE_RE.test(input)) {
    throw new ApiError(400, 'INVALID_DATE', 'transactionDate must be a YYYY-MM-DD string');
  }
  if (Number.isNaN(parseLocalDate(input).getTime())) {
    throw new ApiError(400, 'INVALID_DATE', `Invalid calendar date: ${input}`);
  }
  return input;
}

async function resolveCategory(userId, categoryId) {
  if (!categoryId || !mongoose.isValidObjectId(categoryId)) {
    throw new ApiError(400, 'INVALID_CATEGORY', 'category must reference a category belonging to you');
  }
  const category = await Category.findById(categoryId);
  if (!category || String(category.userId) !== String(userId)) {
    throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  }
  if (category.isArchived) {
    throw new ApiError(400, 'CATEGORY_ARCHIVED', 'This category is archived and cannot be used for new expenses');
  }
  return category;
}

function normalizeType(type) {
  if (type !== 'income' && type !== 'expense') {
    throw new ApiError(400, 'INVALID_TYPE', `type must be 'income' or 'expense'`);
  }
  return type;
}

export async function createTransaction(user, body) {
  const type = normalizeType(body.type);
  const amountPaise = extractAmountPaise(body);
  const transactionDate = normalizeDate(body.transactionDate, user.settings.timezone);
  const doc = {
    userId: user.id,
    type,
    amountPaise,
    transactionDate,
    description: (body.description || '').toString().trim().slice(0, 120),
  };
  if (body.paymentMethod) {
    if (!PAYMENT_METHODS.includes(body.paymentMethod)) {
      throw new ApiError(400, 'INVALID_PAYMENT_METHOD', `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`);
    }
    doc.paymentMethod = body.paymentMethod;
  }
  if (type === 'expense') {
    const category = await resolveCategory(user.id, body.categoryId);
    doc.categoryId = category.id;
  } else {
    const source = body.incomeSource || body.categoryId || 'Other';
    if (!INCOME_SOURCES.includes(source)) {
      throw new ApiError(400, 'INVALID_INCOME_SOURCE', `incomeSource must be one of: ${INCOME_SOURCES.join(', ')}`);
    }
    doc.incomeSource = source;
  }
  return Transaction.create(doc);
}

export async function getTransaction(user, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'INVALID_ID', 'Invalid transaction id');
  const tx = await Transaction.findById(id).populate('categoryId', 'name color');
  if (!tx || String(tx.userId) !== String(user.id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Transaction not found');
  }
  return tx;
}

export async function listTransactions(user, query = {}) {
  const filter = { userId: user.id };
  if (query.type) {
    if (!['income', 'expense'].includes(query.type)) {
      throw new ApiError(400, 'INVALID_TYPE', `type filter must be 'income' or 'expense'`);
    }
    filter.type = query.type;
  }
  if (query.categoryId) {
    if (!mongoose.isValidObjectId(query.categoryId)) {
      throw new ApiError(400, 'INVALID_ID', 'Invalid categoryId filter');
    }
    filter.categoryId = query.categoryId;
  }
  if (query.from && DATE_RE.test(query.from) && query.to && DATE_RE.test(query.to)) {
    filter.transactionDate = { $gte: query.from, $lte: query.to };
  }
  if (query.search && typeof query.search === 'string') {
    const re = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ description: re }, { incomeSource: re }];
  }
  const limit = Math.min(Math.max(parseInt(query.limit || '50', 10) || 50, 1), 200);
  const skip = Math.max(parseInt(query.skip || '0', 10) || 0, 0);
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort({ transactionDate: -1, createdAt: -1 }).skip(skip).limit(limit).populate('categoryId', 'name color'),
    Transaction.countDocuments(filter),
  ]);
  return { items, total, limit, skip };
}

export async function updateTransaction(user, id, patch) {
  const tx = await getTransaction(user, id);
  if (patch.type !== undefined && patch.type !== tx.type) {
    throw new ApiError(400, 'INVALID_TYPE', 'Changing the type of a transaction is not supported; delete it and create a new one');
  }
  if (patch.amount !== undefined || patch.amountPaise !== undefined) {
    tx.amountPaise = extractAmountPaise(patch);
  }
  if (patch.description !== undefined) tx.description = String(patch.description).trim().slice(0, 120);
  if (patch.transactionDate !== undefined) tx.transactionDate = normalizeDate(patch.transactionDate, user.settings.timezone);
  if (patch.paymentMethod !== undefined) {
    if (!PAYMENT_METHODS.includes(patch.paymentMethod)) {
      throw new ApiError(400, 'INVALID_PAYMENT_METHOD', `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`);
    }
    tx.paymentMethod = patch.paymentMethod;
  }
  if (tx.type === 'expense') {
    if (patch.categoryId !== undefined) {
      const category = await resolveCategory(user.id, patch.categoryId);
      tx.categoryId = category.id;
    }
  } else if (patch.incomeSource !== undefined) {
    if (!INCOME_SOURCES.includes(patch.incomeSource)) {
      throw new ApiError(400, 'INVALID_INCOME_SOURCE', `incomeSource must be one of: ${INCOME_SOURCES.join(', ')}`);
    }
    tx.incomeSource = patch.incomeSource;
  }
  await tx.save();
  return tx;
}

export async function deleteTransaction(user, id) {
  const tx = await getTransaction(user, id);
  await tx.deleteOne();
  return tx;
}

// Aggregates: ledger totals. Balance = sum(income) - sum(expense).
export async function ledgerTotals(userId, dateFilter) {
  const match = { userId: new mongoose.Types.ObjectId(userId) };
  if (dateFilter) match.transactionDate = dateFilter;
  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amountPaise' } } },
  ]);
  const byType = { income: 0, expense: 0 };
  for (const row of rows) byType[row._id] = row.total;
  return {
    totalIncomePaise: byType.income,
    totalExpensePaise: byType.expense,
    balancePaise: byType.income - byType.expense,
  };
}

export async function totalsByDate(userId, fromDate, toDate) {
  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        transactionDate: { $gte: fromDate, $lte: toDate },
      },
    },
    { $group: { _id: '$transactionDate', spentPaise: { $sum: '$amountPaise' } } },
  ]);
  const map = Object.fromEntries(rows.map((r) => [r._id, r.spentPaise]));
  return map;
}

export async function expenseTotalForDate(userId, dateStr) {
  const res = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'expense', transactionDate: dateStr } },
    { $group: { _id: null, spentPaise: { $sum: '$amountPaise' } } },
  ]);
  return res[0]?.spentPaise || 0;
}

export async function incomeTotalForDate(userId, dateStr) {
  const res = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'income', transactionDate: dateStr } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
  ]);
  return res[0]?.totalPaise || 0;
}

// Category spending breakdown for a date window (or income by source when byType=income).
export async function spendingByCategory(userId, fromDate, toDate, type = 'expense') {
  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type,
        transactionDate: { $gte: fromDate, $lte: toDate },
      },
    },
    ...(type === 'expense'
      ? [{ $group: { _id: '$categoryId', totalPaise: { $sum: '$amountPaise' } } }]
      : [{ $group: { _id: '$incomeSource', totalPaise: { $sum: '$amountPaise' } } }]),
    { $sort: { totalPaise: -1 } },
  ]);
  const totalPaise = rows.reduce((s, r) => s + r.totalPaise, 0);
  let categoryMap = {};
  if (type === 'expense') {
    const categoryIds = rows.map((r) => r._id).filter(Boolean);
    const categories = await Category.find({ _id: { $in: categoryIds } });
    categoryMap = Object.fromEntries(categories.map((c) => [String(c._id), { name: c.name, color: c.color }]));
  }
  const items = rows
    .filter((r) => r.totalPaise > 0)
    .map((r) => {
      const meta = type === 'expense' ? categoryMap[String(r._id)] : null;
      return {
        categoryId: r._id || null,
        name: meta?.name || (type === 'income' ? r._id : 'Uncategorised'),
        color: meta?.color || '#64748B',
        totalPaise: r.totalPaise,
        share: totalPaise > 0 ? Math.round((r.totalPaise / totalPaise) * 1000) / 10 : 0,
      };
    });
  return { items, totalPaise };
}
