// Development-only routes. app.js never mounts this router in production.
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { ok, fail } from '../utils/response.js';
import { getLastSms } from '../services/sms/index.js';
import { normalizeIndianMobile, toE164 } from '../../shared/phone.js';

const router = Router();

router.get('/demo-data', async (req, res, next) => {
  try {
    const where = { isDemo: true };
    const [users, profiles, expenses, workHistory, familyMembers, approvals] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, state: true, district: true, approvalStatus: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.farmerProfile.findMany({ where }),
      prisma.expense.findMany({ where }),
      prisma.workHistory.findMany({ where }),
      prisma.familyMember.findMany({ where }),
      prisma.approvalRecord.findMany({ where }),
    ]);
    return ok(res, { users, profiles, expenses, workHistory, familyMembers, approvals });
  } catch (err) {
    return next(err);
  }
});

// The last SMS "sent" by the development console provider. Lets automated tests read OTP codes.
// Only answers when SMS_PROVIDER=console (which env.js forbids in production).
router.get('/last-sms', (req, res) => {
  const mobile = normalizeIndianMobile(req.query.mobile);
  const message = mobile ? getLastSms(toE164(mobile)) : null;
  if (!message) return fail(res, 404, 'NOT_FOUND', 'No development SMS found');
  return ok(res, message);
});

export default router;
