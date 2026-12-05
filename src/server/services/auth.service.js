import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';

const BCRYPT_ROUNDS = 12;
const ADMIN_ROLES = ['STATE_ADMIN', 'SUPER_ADMIN'];
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

export async function registerFarmer(input) {
  const passwordHash = await hashPassword(input.password);
  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        mobile: input.mobile,
        passwordHash,
        authProvider: 'LOCAL',
        state: input.state,
        district: input.district,
        landSize: input.landSize,
        role: 'FARMER',
        approvalStatus: 'PENDING',
      },
    });
  } catch (err) {
    if (err?.code === 'P2002') {
      throw new HttpError(409, 'ALREADY_REGISTERED', 'An account with this email or mobile number already exists');
    }
    throw err;
  }
}

export async function authenticate({ email, password, portal }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  const portalOk = user && (portal === 'admin' ? ADMIN_ROLES.includes(user.role) : user.role === 'FARMER');
  if (!user || !user.passwordHash || !valid || !portalOk) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }
  return user;
}

/**
 * Changes the password of a signed-in user. Bumping tokenVersion signs the account out everywhere else;
 * the caller issues a fresh token for the current device. Accounts that only use Google must go through the
 * OTP recovery flow to create a password (a hijacked Google session alone cannot add one).
 */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue');
  if (!user.passwordHash) {
    throw new HttpError(409, 'NO_PASSWORD_SET', 'This account signs in with Google and has no password yet');
  }
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'WRONG_PASSWORD', 'The current password is incorrect', { fields: { currentPassword: 'v.currentPasswordWrong' } });
  }
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'The new password must be different', { fields: { newPassword: 'v.passwordSame' } });
  }
  return prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
  });
}

export async function authenticateWithGoogle(credential) {
  if (!googleClient) throw new HttpError(503, 'GOOGLE_NOT_CONFIGURED', 'Google login is not configured.');

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, 'INVALID_GOOGLE_TOKEN', 'Google sign-in failed. Please try again.');
  }
  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new HttpError(401, 'INVALID_GOOGLE_TOKEN', 'Google sign-in failed. Please try again.');
  }

  const email = payload.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { googleId: payload.sub } });

  if (!user) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Never auto-link: our password accounts are not email-verified, so linking would allow account pre-hijacking.
      throw new HttpError(409, 'EMAIL_USES_PASSWORD', 'An account with this email already exists. Please log in with your password.');
    }
    user = await prisma.user.create({
      data: {
        name: payload.name || email.split('@')[0],
        email,
        googleId: payload.sub,
        authProvider: 'GOOGLE',
        role: 'FARMER',
        approvalStatus: 'PENDING',
      },
    });
  }

  if (user.role !== 'FARMER') throw new HttpError(403, 'FORBIDDEN', 'This account cannot use Google login');
  return user;
}
