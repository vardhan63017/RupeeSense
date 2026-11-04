export function rupees(paise, { sign = false } = {}) {
  if (typeof paise !== 'number' || Number.isNaN(paise)) return '₹0.00';
  const abs = Math.abs(paise) / 100;
  const num = abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const prefix = paise < 0 ? '-₹' : sign ? '+₹' : '₹';
  return `${prefix}${num}`;
}

export function formatInputDate(date) {
  return new Date(date).toISOString().split('T')[0];
}
