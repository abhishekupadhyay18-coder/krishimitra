import { Router } from 'express';
import { requireFamily, requireFarmPermission } from '../middleware/familyAuth.js';
import { validate } from '../middleware/validate.js';
import { validateQuery } from '../middleware/validateQuery.js';
import { uuidParam } from '../middleware/uuidParam.js';
import { aiLimiter, otpStartLimiter, otpVerifyLimiter } from '../middleware/rateLimiters.js';
import { familyOtpStartSchema, otpVerifySchema } from '../validators/account.schemas.js';
import { expenseQuerySchema, workCreateSchema, workQuerySchema } from '../validators/farm.schemas.js';
import { chatSchema } from '../validators/ai.schemas.js';
import { startOtp, verifyOtp, logout, me, overview, expenses, workList, workAdd, chat } from '../controllers/familyAccess.controller.js';

// Mounted at /api/family-access. Family members sign in with a mobile OTP; every farm route re-checks the
// member's permission in the database (see middleware/familyAuth.js).
const router = Router();
router.param('farmerId', uuidParam);

router.post('/otp/start', otpStartLimiter, validate(familyOtpStartSchema), startOtp);
router.post('/otp/verify', otpVerifyLimiter, validate(otpVerifySchema), verifyOtp);
router.post('/logout', logout);
router.get('/me', requireFamily, me);

const farm = (permission) => [requireFamily, requireFarmPermission(permission)];
router.get('/farms/:farmerId/overview', ...farm('VIEW_FARM'), overview);
router.get('/farms/:farmerId/expenses', ...farm('VIEW_EXPENSES'), validateQuery(expenseQuerySchema), expenses);
router.get('/farms/:farmerId/work-history', ...farm('VIEW_FARM'), validateQuery(workQuerySchema), workList);
router.post('/farms/:farmerId/work-history', ...farm('ADD_WORK'), validate(workCreateSchema), workAdd);
router.post('/farms/:farmerId/ai/chat', ...farm('VIEW_AI'), aiLimiter, validate(chatSchema), chat);

export default router;
