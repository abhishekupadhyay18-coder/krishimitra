// Single source of truth for the password rule (used by BOTH frontend and backend).
export const MIN_PASSWORD_LENGTH = 8;
// bcrypt only reads the first 72 BYTES. Counting bytes (not characters) stops two different long
// passwords from silently becoming the same one.
export const MAX_PASSWORD_BYTES = 72;
export const MAX_PASSWORD_LENGTH = MAX_PASSWORD_BYTES; // kept for the message text
export const PASSWORD_RULE_MESSAGE = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;

const byteLength = (value) => new TextEncoder().encode(value).length;

/** @returns {'min'|'max'|null} which rule is broken, or null when the password is valid */
export function passwordErrorCode(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) return 'min';
  if (byteLength(password) > MAX_PASSWORD_BYTES) return 'max';
  return null;
}

/** @returns {string|null} English error message, or null when valid */
export function validatePassword(password) {
  const code = passwordErrorCode(password);
  if (code === 'min') return PASSWORD_RULE_MESSAGE;
  if (code === 'max') return `Password must be at most ${MAX_PASSWORD_BYTES} bytes`;
  return null;
}
