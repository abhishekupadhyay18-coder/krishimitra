import { useMemo } from 'react';
import { useI18n } from '../context/I18nContext.jsx';
import { formatDate, formatDateTime, formatMoney } from '../utils/format.js';

/** Money and date formatters bound to the selected language. */
export function useFormat() {
  const { locale } = useI18n();
  return useMemo(
    () => ({
      money: (n) => formatMoney(n, locale),
      date: (iso) => formatDate(iso, locale),
      dateTime: (value) => formatDateTime(value, locale),
    }),
    [locale],
  );
}
