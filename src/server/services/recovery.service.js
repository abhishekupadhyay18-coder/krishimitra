import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { sameName } from '../utils/names.js';
import { hashPassword } from './auth.service.js';
import { isSmsConfigured } from './sms/index.js';
import { otpSms } from './sms/templates.js';
import { otp } from './otp.service.js';

const unavailable = () =>
  new HttpError(503, 'RECOVERY_UNAVAILABLE', 'Account recovery by mobile OTP is not available right now. Please contact support.');

/**
 * Step 1. Either { email } or { name, mobile }. The answer is identical whether or not an account matches,
 * so this cannot be used to find out who is registered. The only honest exception is "SMS is not configured".
 * Only FARMER accounts that have a registered mobile number can be recovered this way (admins use the CLI).
 */
export async function startRecovery({ email, name, mobile }) {
  if (!isSmsConfigured()) throw unavailable();

  let user = null;
  if (email) {
    user = await prisma.user.findUnique({ where: { email } });
  } else {
    user = await prisma.user.findUnique({ where: { mobile } });
    if (user && !sameName(user.name, name)) user = null;
  }

  const eligible = user && user.role === 'FARMER' && user.mobile;
  if (!eligible) return otp.decoy();
  return otp.issue({ purpose: 'ACCOUNT_RECOVERY', mobile: user.mobile, userId: user.id, smsBody: otpSms });
}

/** Step 2. A correct code returns the login email (so a farmer who forgot it can find it) and a one-time reset token. */
export const verifyRecovery = ({ challengeId, code }) => otp.verifyRecovery({ challengeId, code });

/** Step 3. Sets the new password. Every older session for the account stops working. */
export async function resetPasswordWithToken({ resetToken, newPassword }) {
  const passwordHash = await hashPassword(newPassword);
  await otp.resetPassword({ resetToken, passwordHash });
}
