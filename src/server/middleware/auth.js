import { prisma } from '../lib/prisma.js';
import { USER_SELECT } from '../lib/userSelect.js';
import { readSession } from '../lib/session.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * The user (role, state, approval status) is ALWAYS re-read from the database, never from the token.
 * A token whose version no longer matches (password changed or reset) is rejected.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const session = readSession(req, 'user');
  if (!session) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue');
  const user = await prisma.user.findUnique({ where: { id: session.sub }, select: USER_SELECT });
  if (!user || user.tokenVersion !== session.ver) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue');
  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this resource'));
  }
  return next();
};

/** For farmer services: only approved farmers pass. */
export const requireApproved = (req, res, next) => {
  if (req.user?.approvalStatus !== 'APPROVED') {
    return next(new HttpError(403, 'NOT_APPROVED', 'Available after state approval'));
  }
  return next();
};
