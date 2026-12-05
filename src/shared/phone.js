// Indian mobile numbers. Plain JavaScript (no Node or browser APIs) so the server, web app and a future mobile app share it.
export const MOBILE_RE = /^[6-9]\d{9}$/;

/**
 * Accepts "9876543210", "+91 98765 43210", "09876543210" and returns the 10-digit number, or null if invalid.
 * @param {unknown} input
 * @returns {string|null}
 */
export function normalizeIndianMobile(input) {
  const cleaned = String(input ?? '').replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(cleaned)) return null;
  let digits = cleaned;
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return MOBILE_RE.test(digits) ? digits : null;
}

/** "9876543210" -> "+919876543210" (the format SMS providers expect). */
export const toE164 = (mobile10) => `+91${mobile10}`;
