import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { passwordChangeLimiter } from '../middleware/rateLimiters.js';
import { deleteAccountSchema } from '../validators/account.schemas.js';
import { removeAccount } from '../controllers/account.controller.js';

// Mounted at /api/account. Farmers only: admin accounts are removed by a Super Admin.
const router = Router();
router.use(requireAuth, requireRole('FARMER'));

router.post('/delete', passwordChangeLimiter, validate(deleteAccountSchema), removeAccount);

export default router;
