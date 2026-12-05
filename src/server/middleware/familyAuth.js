import { prisma } from '../lib/prisma.js';
import { readSession } from '../lib/session.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hasPermission } from '../utils/familyPermissions.js';

/** A family member is identified by the mobile number they proved with an OTP. */
export const requireFamily = asyncHandler(async (req, res, next) => {
  const session = readSession(req, 'family');
  if (!session) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue');
  req.family = { mobile: session.sub };
  next();
});

/**
 * Checks, in the database and on EVERY request, that this mobile number is a family member of
 * the farmer in :farmerId, that the farmer is approved, and that the member holds `permission`.
 * Not a member -> 404 (does not reveal whether the farm exists). Member without permission -> 403.
 */
export const requireFarmPermission = (permission) =>
  asyncHandler(async (req, res, next) => {
    const farmerId = req.params.farmerId;
    const member = await prisma.familyMember.findFirst({
      where: { userId: farmerId, mobileOrEmail: req.family.mobile, user: { role: 'FARMER', approvalStatus: 'APPROVED' } },
    });
    if (!member) throw new HttpError(404, 'NOT_FOUND', 'Farm not found');
    if (permission && !hasPermission(member.permissions, permission)) {
      throw new HttpError(403, 'PERMISSION_DENIED', 'You do not have permission to do this');
    }
    req.farm = { farmerId, member };
    next();
  });
