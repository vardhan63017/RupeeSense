export function toPaise(value) {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (!Number.isFinite(num)) return NaN;
  const paise = Math.round(num * 100);
  return paise;
}

export function fromPaise(paise) {
  return paise / 100;
}

export function formatRupees(paise) {
  const negative = paise < 0;
  const abs = Math.abs(paise) / 100;
  const formatted = abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return negative ? `-₹${formatted}` : `₹${formatted}`;
}

export function assertPositivePaise(value) {
  if (!Number.isInteger(value) || value <= 0) {
    const error = new Error('amount must be a positive amount in paise (integer)');
    error.statusCode = 400;
    error.code = 'INVALID_AMOUNT';
    throw error;
  }
  return value;
}
