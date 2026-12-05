import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'km_token';
export const FAMILY_COOKIE_NAME = 'km_family';
const DAY_MS = 24 * 60 * 60 * 1000;

const cookieBase = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
});

/** typ separates farmer/admin sessions ("user") from family-member sessions ("family"). */
function sign(typ, subject, expiresIn, extra = {}) {
  return jwt.sign({ typ, ...extra }, env.JWT_SECRET, { algorithm: 'HS256', subject, expiresIn });
}

// ----- farmer / admin sessions. `ver` is the user's tokenVersion: changing the password bumps it and
// every older token (cookie or mobile) stops working.

/** Web: signed JWT in an HttpOnly cookie. Without "remember" it is a browser-session cookie. */
export function startSession(res, userId, remember = false, tokenVersion = 0) {
  const options = cookieBase();
  if (remember) options.maxAge = 30 * DAY_MS;
  res.cookie(COOKIE_NAME, sign('user', userId, remember ? '30d' : '1d', { ver: tokenVersion }), options);
}

/** Native/mobile apps cannot rely on cookies: they store this token securely and send it as a Bearer token. */
export const issueApiToken = (userId, tokenVersion = 0) => sign('user', userId, '30d', { ver: tokenVersion });

export function clearSession(res) {
  res.clearCookie(COOKIE_NAME, cookieBase());
}

// ----- family-member sessions (proved by mobile OTP). Authorisation is re-checked in the database on every request.
const FAMILY_SESSION = '12h';

export function startFamilySession(res, mobile) {
  res.cookie(FAMILY_COOKIE_NAME, sign('family', mobile, FAMILY_SESSION), cookieBase());
}

export const issueFamilyApiToken = (mobile) => sign('family', mobile, FAMILY_SESSION);

export function clearFamilySession(res) {
  res.clearCookie(FAMILY_COOKIE_NAME, cookieBase());
}

/**
 * Reads a Bearer token or the cookie that belongs to `type`.
 * @param {'user'|'family'} type
 * @returns {{sub: string, ver: number}|null}
 */
export function readSession(req, type = 'user') {
  const header = req.headers.authorization;
  const bearer = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const token = bearer || req.cookies?.[type === 'family' ? FAMILY_COOKIE_NAME : COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    const tokenType = payload.typ ?? 'user'; // tokens issued before Phase 6 have no "typ"
    if (tokenType !== type || typeof payload.sub !== 'string') return null;
    return { sub: payload.sub, ver: Number.isInteger(payload.ver) ? payload.ver : 0 };
  } catch {
    return null;
  }
}
