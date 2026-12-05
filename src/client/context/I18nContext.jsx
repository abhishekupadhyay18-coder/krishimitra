import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGES, isSupportedLanguage, languageInfo } from '../../shared/i18n/languages.js';
import { hasMessage, translate } from '../../shared/i18n/index.js';

const I18nContext = createContext(null);
const STORAGE_KEY = 'km_lang';

function detectLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(stored)) return stored;
  } catch {
    // ignore: fall through to the browser language
  }
  const browser = (navigator.language || '').slice(0, 2).toLowerCase();
  return isSupportedLanguage(browser) ? browser : DEFAULT_LANGUAGE;
}

export function I18nProvider({ children }) {
  const [language, setLang] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (!isSupportedLanguage(code)) return;
    setLang(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // storage unavailable: the choice applies for this visit only
    }
  }, []);

  /** t(key, {name: 'x'}, 'fallback text') */
  const t = useCallback((key, params, fallback) => translate(language, key, params, fallback), [language]);

  /** Turns an API error into a message in the selected language, using the server's error code. */
  const tError = useCallback(
    (err, fallbackKey = 'error.generic') => {
      const key = err?.code ? `error.${err.code}` : null;
      if (key && hasMessage(language, key)) return translate(language, key);
      return err?.message || translate(language, fallbackKey);
    },
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t, tError, languages: LANGUAGES, locale: languageInfo(language).locale }),
    [language, setLanguage, t, tError],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
