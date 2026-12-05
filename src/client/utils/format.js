export function formatMoney(n, locale = 'en-IN') {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
}

/** @param {string} iso date-only string "YYYY-MM-DD" (rendered in UTC so it never shifts a day) */
export function formatDate(iso, locale = 'en-IN') {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(value, locale = 'en-IN') {
  return new Date(value).toLocaleString(locale);
}

/** Today's date in the user's local time, as YYYY-MM-DD. */
export const todayStr = () => new Date().toLocaleDateString('en-CA');
