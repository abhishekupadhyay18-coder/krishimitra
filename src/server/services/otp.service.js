import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { sendSms } from './sms/index.js';
import { createOtpService } from './otp.core.js';

/** The real one-time-password service: Prisma + SMS provider + the server secret. */
export const otp = createOtpService({ db: prisma, sendSms, secret: env.JWT_SECRET });
