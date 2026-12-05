import { VALIDATION_PARAMS } from './validation.js';

/**
 * Field errors are stored as translation keys ("v.mobile") or, for errors that came from the server,
 * as plain text. This translates the keys at render time, so a language change updates open forms.
 * @param {Record<string, string>} raw
 * @param {(key: string, params?: object) => string} t
 */
export function fieldErrors(raw, t) {
  const out = {};
  for (const [field, value] of Object.entries(raw || {})) {
    out[field] = typeof value === 'string' && value.startsWith('v.') ? t(value, VALIDATION_PARAMS) : value;
  }
  return out;
}
