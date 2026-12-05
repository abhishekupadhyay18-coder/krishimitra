// One-time-password logic with NO imports of the database or environment, so it can be tested with a fake
// database. src/server/services/otp.service.js wires it to Prisma, the SMS provider and the real secret.
import crypto from 'node:crypto';
import { HttpError } from '../utils/httpError.js';
import { generateOtp, generateToken, hashOtp, hashToken, otpMatches } from '../utils/otp.js';
import { toE164 } from '../../shared/phone.js';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const RESET_TTL_MS = 15 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_SENDS_PER_HOUR = 5;

const invalidOtp = () => new HttpError(400, 'INVALID_OTP', 'The code is incorrect or has expired.');
const invalidReset = () => new HttpError(400, 'INVALID_RESET_TOKEN', 'This reset link has expired. Please start again.');

/**
 * @param {object} deps
 * @param {object} deps.db Prisma-like client (otpChallenge, user, $transaction)
 * @param {(msg: {to: string, body: string, template: object}) => Promise<void>} deps.sendSms
 * @param {string} deps.secret server secret used to hash codes
 * @param {() => Date} [deps.now]
 * @param {() => string} [deps.makeId]
 */
export function createOtpService({ db, sendSms, secret, now = () => new Date(), makeId = () => crypto.randomUUID() }) {
  const view = (challengeId) => ({
    challengeId,
    expiresInSeconds: OTP_TTL_MS / 1000,
    resendAfterSeconds: RESEND_COOLDOWN_MS / 1000,
  });

  /** Looks like a real challenge but is not stored, so an unknown account cannot be told apart from a known one. */
  const decoy = () => view(makeId());

  /**
   * Creates a challenge and texts the code. Throttled requests return a decoy or the still-valid recent
   * challenge, so the response never reveals whether an account exists.
   */
  async function issue({ purpose, mobile, userId = null, smsBody }) {
    const t = now();
    await db.otpChallenge.deleteMany({ where: { expiresAt: { lt: new Date(t.getTime() - 24 * 60 * 60 * 1000) } } });

    const recent = await db.otpChallenge.findFirst({
      where: { purpose, mobile, verifiedAt: null, consumedAt: null, createdAt: { gt: new Date(t.getTime() - RESEND_COOLDOWN_MS) } },
      orderBy: { createdAt: 'desc' },
    });
    if (recent) return view(recent.id);

    const sentLastHour = await db.otpChallenge.count({
      where: { purpose, mobile, createdAt: { gt: new Date(t.getTime() - 60 * 60 * 1000) } },
    });
    if (sentLastHour >= MAX_SENDS_PER_HOUR) return decoy();

    const id = makeId();
    const code = generateOtp();
    await db.otpChallenge.create({
      data: { id, purpose, mobile, userId, codeHash: hashOtp(code, id, secret), expiresAt: new Date(t.getTime() + OTP_TTL_MS) },
    });
    try {
      await sendSms({ to: toE164(mobile), body: smsBody(code), template: { name: 'otp', vars: { code } } });
    } catch (err) {
      // Logged for the operator. The caller still gets the same generic answer, so this cannot be used to probe accounts.
      console.error('OTP SMS could not be sent:', String(err?.message ?? err).slice(0, 200));
    }
    return view(id);
  }

  /** Spends one attempt on a live challenge and checks the code. Returns the challenge row or throws INVALID_OTP. */
  async function checkCode({ purpose, challengeId, code }) {
    const t = now();
    const claimed = await db.otpChallenge.updateMany({
      where: {
        id: challengeId,
        purpose,
        verifiedAt: null,
        consumedAt: null,
        expiresAt: { gt: t },
        attempts: { lt: MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });
    if (claimed.count === 0) throw invalidOtp();
    const row = await db.otpChallenge.findUnique({ where: { id: challengeId } });
    if (!row || !otpMatches(code, row.id, secret, row.codeHash)) throw invalidOtp();
    return row;
  }

  /** A correct code works exactly once, even if two requests race. */
  async function markVerified(row, extra = {}) {
    const done = await db.otpChallenge.updateMany({ where: { id: row.id, verifiedAt: null }, data: { verifiedAt: now(), ...extra } });
    if (done.count === 0) throw invalidOtp();
  }

  /** Account recovery: a correct code returns a one-time reset token and the account's login email. */
  async function verifyRecovery({ challengeId, code }) {
    const row = await checkCode({ purpose: 'ACCOUNT_RECOVERY', challengeId, code });
    const resetToken = generateToken();
    await markVerified(row, { resetTokenHash: hashToken(resetToken), resetExpiresAt: new Date(now().getTime() + RESET_TTL_MS) });
    const user = await db.user.findUnique({ where: { id: row.userId }, select: { email: true } });
    return { resetToken, email: user?.email ?? null };
  }

  /** Family login: a correct code proves the person holds this mobile number. */
  async function verifyLogin({ challengeId, code }) {
    const row = await checkCode({ purpose: 'FAMILY_LOGIN', challengeId, code });
    await markVerified(row, { consumedAt: now() });
    return { mobile: row.mobile };
  }

  /**
   * Sets the new password hash with a reset token. The token works once, expires, and the user's
   * tokenVersion goes up so every existing session (cookie or mobile token) stops working.
   */
  async function resetPassword({ resetToken, passwordHash }) {
    const t = now();
    return db.$transaction(async (tx) => {
      const row = await tx.otpChallenge.findUnique({ where: { resetTokenHash: hashToken(resetToken) } });
      if (!row || row.purpose !== 'ACCOUNT_RECOVERY' || row.consumedAt || !row.resetExpiresAt || row.resetExpiresAt <= t) {
        throw invalidReset();
      }
      const claimed = await tx.otpChallenge.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: t } });
      if (claimed.count === 0) throw invalidReset();
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
      await tx.otpChallenge.deleteMany({ where: { userId: row.userId, id: { not: row.id } } });
      return { userId: row.userId };
    });
  }

  return { issue, decoy, verifyRecovery, verifyLogin, resetPassword };
}
