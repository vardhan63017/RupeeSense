/**
 * Development fixtures for visual preview during Stage 1.
 * IMPORTANT: Clearly marked as sample preview data; not real user records.
 */

export const isDevFixture = true;

export const fixtureMetrics = {
  availableBalancePaise: 1484000, // ₹14,840.00
  totalIncomePaise: 1500000,      // ₹15,000.00
  totalExpensesPaise: 16000,      // ₹160.00
  savingsRatePercent: 98.9,
};

export const fixtureRecentTransactions = [
  {
    id: 'tx_sample_1',
    description: 'Monthly Salary Allowance',
    category: 'Salary',
    type: 'income',
    amount: 15000,
    paymentMethod: 'Bank Transfer',
    date: '2026-10-01',
  },
  {
    id: 'tx_sample_2',
    description: 'Metro smart card recharge',
    category: 'Transport',
    type: 'expense',
    amount: 80,
    paymentMethod: 'UPI',
    date: '2026-10-12',
  },
  {
    id: 'tx_sample_3',
    description: 'Cafeteria lunch',
    category: 'Food',
    type: 'expense',
    amount: 60,
    paymentMethod: 'UPI',
    date: '2026-10-14',
  },
  {
    id: 'tx_sample_4',
    description: 'Evening tea & snacks',
    category: 'Snacks',
    type: 'expense',
    amount: 20,
    paymentMethod: 'Cash',
    date: '2026-10-15',
  },
];

export const fixtureCategoryBreakdown = [
  { category: 'Transport', amount: 80, percentage: 50.0, color: '#6A00F4' },
  { category: 'Food', amount: 60, percentage: 37.5, color: '#16A34A' },
  { category: 'Snacks', amount: 20, percentage: 12.5, color: '#EA580C' },
];

export const fixtureTrendPoints = [
  { day: 'W1', income: 15000, expense: 0 },
  { day: 'W2', income: 0, expense: 80 },
  { day: 'W3', income: 0, expense: 80 },
  { day: 'W4', income: 0, expense: 0 },
];
