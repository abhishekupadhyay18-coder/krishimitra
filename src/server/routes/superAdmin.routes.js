import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uuidParam } from '../middleware/uuidParam.js';
import { passwordChangeLimiter } from '../middleware/rateLimiters.js';
import { createStateAdminSchema, resetAdminPasswordSchema } from '../validators/account.schemas.js';
import { overview, list, create, resetPassword, remove } from '../controllers/superAdmin.controller.js';

// Mounted at /api/super. SUPER_ADMIN only (a State Admin or farmer gets 403).
const router = Router();
router.use(requireAuth, requireRole('SUPER_ADMIN'));
router.param('id', uuidParam);

router.get('/overview', overview);
router.get('/state-admins', list);
router.post('/state-admins', passwordChangeLimiter, validate(createStateAdminSchema), create);
router.post('/state-admins/:id/reset-password', passwordChangeLimiter, validate(resetAdminPasswordSchema), resetPassword);
router.delete('/state-admins/:id', remove);

export default router;
