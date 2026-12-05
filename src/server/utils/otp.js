import crypto from 'node:crypto';

export const OTP_LENGTH = 6;

/** A random 6-digit code from a cryptographically secure source. */
export function generateOtp() {
  return String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

/** The code is never stored: only an HMAC bound to the challenge id and a server secret. */
export function hashOtp(code, challengeId, secret) {
  return crypto.createHmac('sha256', secret).update(`otp:${challengeId}:${code}`).digest('hex');
}

/** Constant-time comparison. */
export function otpMatches(code, challengeId, secret, expectedHash) {
  const actual = Buffer.from(hashOtp(code, challengeId, secret), 'hex');
  const expected = Buffer.from(String(expectedHash ?? ''), 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

/** A random single-use token (shown to the user once) and its SHA-256 hash (stored). */
export const generateToken = () => crypto.randomBytes(32).toString('hex');
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
