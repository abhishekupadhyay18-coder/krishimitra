import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const message = { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } };
const mult = env.RATE_LIMIT_MULTIPLIER; // 1 in production (env.js enforces it)

const limited = (windowMs, limit, extra = {}) =>
  rateLimit({ windowMs, limit: limit * mult, standardHeaders: 'draft-7', legacyHeaders: false, message, ...extra });

// Per-person key for limiters that run AFTER authentication (farmer id, or family member mobile).
const actorKey = (req) => req.user?.id ?? `family:${req.family?.mobile}`;

export const apiLimiter = limited(15 * 60 * 1000, 300);
export const authLimiter = limited(15 * 60 * 1000, env.NODE_ENV === 'production' ? 20 : 100);

// Paid or sensitive actions.
export const aiLimiter = limited(60 * 1000, 15, { keyGenerator: actorKey });
export const scanLimiter = limited(10 * 60 * 1000, 10, { keyGenerator: actorKey });
export const passwordChangeLimiter = limited(15 * 60 * 1000, 10, { keyGenerator: actorKey });

// OTP endpoints (per IP). The OTP service adds its own per-mobile limits on top (cooldown, hourly cap, attempts).
export const otpStartLimiter = limited(60 * 60 * 1000, 10);
export const otpVerifyLimiter = limited(15 * 60 * 1000, 20);
