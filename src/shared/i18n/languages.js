/**
 * Language registry: the ONE place that lists supported languages.
 *
 * To add a language (for example Tamil):
 *   1. create src/shared/i18n/ta.js with the same keys as en.js
 *   2. add it to LANGUAGES below and to MESSAGES in index.js
 *   3. run `npm run i18n:check`
 * The language menu, server-side validation and the AI prompts all read this registry,
 * so nothing else needs to change. Missing keys fall back to English.
 *
 * Plain JavaScript with no browser or Node APIs, so a future mobile app can import it too.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', locale: 'en-IN', aiName: 'simple English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', locale: 'hi-IN', aiName: 'Hindi (Devanagari script)' },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
export const DEFAULT_LANGUAGE = 'en';

export const isSupportedLanguage = (code) => LANGUAGE_CODES.includes(code);
export const languageInfo = (code) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
