import { INDIAN_STATES } from '../../shared/states.js';
import { MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH, passwordErrorCode } from '../../shared/password.js';

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validators return translation KEYS (starting with "v."), never English text. See utils/errors.js.
export const VALIDATION_PARAMS = { min: MIN_PASSWORD_LENGTH, max: MAX_PASSWORD_LENGTH };

export function validateEmail(value) {
  return EMAIL_RE.test(String(value ?? '').trim()) ? null : 'v.email';
}

export function validatePassword(password) {
  const code = passwordErrorCode(password);
  if (code === 'min') return 'v.passwordMin';
  if (code === 'max') return 'v.passwordMax';
  return null;
}

/** Mirrors the server rules. With requireAll=false only non-empty fields are checked. */
export function validateBasic(values, { requireAll }) {
  const errors = {};
  const check = (key, fn) => {
    const v = String(values[key] ?? '').trim();
    if (!v) {
      if (requireAll) errors[key] = 'v.required';
      return;
    }
    const message = fn(v);
    if (message) errors[key] = message;
  };
  check('name', (v) => (v.length < 2 ? 'v.name' : null));
  check('mobile', (v) => (MOBILE_RE.test(v) ? null : 'v.mobile'));
  check('state', (v) => (INDIAN_STATES.includes(v) ? null : 'v.state'));
  check('district', (v) => (v.length < 2 ? 'v.district' : null));
  check('landSize', (v) => {
    if (!(Number(v) > 0)) return 'v.landSizePositive';
    return Number(v) > 100000 ? 'v.landSizeLarge' : null;
  });
  return errors;
}
