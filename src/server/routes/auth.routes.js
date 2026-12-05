import { Router } from 'express';
import { authLimiter, passwordChangeLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema, googleSchema } from '../validators/schemas.js';
import { changePasswordSchema } from '../validators/account.schemas.js';
import { register, login, google, logout, me, changeOwnPassword } from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/google', authLimiter, validate(googleSchema), google);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.post('/change-password', requireAuth, passwordChangeLimiter, validate(changePasswordSchema), changeOwnPassword);

export default router;
