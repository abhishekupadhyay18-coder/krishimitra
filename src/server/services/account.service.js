import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';

/**
 * A farmer permanently deletes their own account. Proof of identity: the password, or for accounts that have
 * no password (Google-only) the typed email address. Profile, expenses, work history, family members, approval
 * records and OTP records are removed by the database (cascade); nothing is kept.
 */
export async function deleteOwnAccount(userId, { password, confirmEmail }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== 'FARMER') throw new HttpError(403, 'FORBIDDEN', 'You do not have access to this resource');

  if (user.passwordHash) {
    if (!password || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(400, 'WRONG_PASSWORD', 'The password is incorrect', { fields: { password: 'v.currentPasswordWrong' } });
    }
  } else if (confirmEmail !== user.email) {
    throw new HttpError(400, 'CONFIRMATION_MISMATCH', 'The email does not match your account', { fields: { confirmEmail: 'v.emailMismatch' } });
  }

  await prisma.$transaction([
    prisma.otpChallenge.deleteMany({ where: user.mobile ? { OR: [{ userId }, { mobile: user.mobile }] } : { userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
}
