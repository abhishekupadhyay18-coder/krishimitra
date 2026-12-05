import { Router } from 'express';
import { otpStartLimiter, otpVerifyLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { recoverStartSchema, otpVerifySchema, recoverResetSchema } from '../validators/account.schemas.js';
import { start, verify, reset } from '../controllers/recovery.controller.js';

// Mounted at /api/auth/recover. Public on purpose: the person has lost their password and/or login ID.
const router = Router();

router.post('/start', otpStartLimiter, validate(recoverStartSchema), start);
router.post('/verify', otpVerifyLimiter, validate(otpVerifySchema), verify);
router.post('/reset', otpVerifyLimiter, validate(recoverResetSchema), reset);

export default router;
