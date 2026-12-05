import en from './en.js';
import hi from './hi.js';
import { DEFAULT_LANGUAGE } from './languages.js';

export const MESSAGES = { en, hi };

function interpolate(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] !== undefined && params[name] !== null ? String(params[name]) : match,
  );
}

export function hasMessage(language, key) {
  return Boolean(MESSAGES[language]?.[key] ?? MESSAGES[DEFAULT_LANGUAGE][key]);
}

/**
 * Looks up a message. Order: selected language, then English, then `fallback`, then the key itself.
 * @param {string} language
 * @param {string} key
 * @param {Record<string, string|number>} [params] values for {placeholders}
 * @param {string} [fallback]
 */
export function translate(language, key, params, fallback) {
  const text = MESSAGES[language]?.[key] ?? MESSAGES[DEFAULT_LANGUAGE][key] ?? fallback ?? key;
  return interpolate(text, params);
}
