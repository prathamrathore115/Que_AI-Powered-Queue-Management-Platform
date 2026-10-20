import { useState, useCallback } from 'react';
import { translations } from './translations';

let currentLocale = 'en';

export function setLocale(locale) {
  if (translations[locale]) {
    currentLocale = locale;
  }
}

export function getLocale() {
  return currentLocale;
}

/**
 * Translation hook providing t(key, fallback)
 */
export function useTranslation() {
  const [locale] = useState(currentLocale);

  const t = useCallback(
    (keyPath, fallback = '') => {
      const parts = keyPath.split('.');
      let current = translations[locale] || translations.en;
      for (const part of parts) {
        if (!current || typeof current !== 'object') {
          return fallback || keyPath;
        }
        current = current[part];
      }
      return typeof current === 'string' ? current : fallback || keyPath;
    },
    [locale]
  );

  const formatDate = useCallback((date, options = {}) => {
    if (!date) return '';
    return new Intl.DateTimeFormat(locale, options).format(new Date(date));
  }, [locale]);

  const formatNumber = useCallback((number, options = {}) => {
    if (number === null || number === undefined) return '';
    return new Intl.NumberFormat(locale, options).format(number);
  }, [locale]);

  const formatCurrency = useCallback((amount, currency = 'USD') => {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  }, [locale]);

  return { t, locale, formatDate, formatNumber, formatCurrency };
}
