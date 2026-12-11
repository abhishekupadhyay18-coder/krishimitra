import { z } from 'zod';
import { email, name, password, state } from './schemas.js';
import { normalizeIndianMobile } from '../../shared/phone.js';

// Accepts "98765 43210", "+91 98765 43210" and so on; the parsed value is the clean 10-digit number.
const looseMobile = z
  .string()
  .trim()
  .transform((v) => normalizeIndianMobile(v))
  .refine((v) => v !== null, 'v.mobile');

const challengeId = z.string().uuid('v.invalid');
const otpCode = z.string().trim().regex(/^\d{6}$/, 'v.otp');

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'v.passwordRequired').max(200, 'v.invalid'),
    newPassword: password,
  })
  .strict();

/** Forgot password / forgot login ID: either { email } or { name, mobile }. */
export const recoverStartSchema = z
  .object({
    email: email.optional(),
    name: name.optional(),
    mobile: z.string().trim().optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const issue = (path, message) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (v.email) {
      if (v.name || v.mobile) issue('email', 'v.invalid');
      return;
    }
    if (!v.name) issue('name', 'v.name');
    if (!v.mobile || normalizeIndianMobile(v.mobile) === null) issue('mobile', 'v.mobile');
  })
  .transform((v) => (v.email ? { email: v.email } : { name: v.name, mobile: normalizeIndianMobile(v.mobile) }));

export const otpVerifySchema = z.object({ challengeId, code: otpCode }).strict();

export const recoverResetSchema = z
  .object({ resetToken: z.string().regex(/^[a-f0-9]{64}$/, 'v.invalid'), newPassword: password })
  .strict();

export const familyOtpStartSchema = z.object({ mobile: looseMobile }).strict();

/** Super Admin creates a State Admin (same rules as the command-line script). */
export const createStateAdminSchema = z.object({ name, email, state, password }).strict();
export const resetAdminPasswordSchema = z.object({ newPassword: password }).strict();

/** Farmer deletes their own account: password (accounts that have one) or the typed email (Google-only accounts). */
export const deleteAccountSchema = z
  .object({ password: z.string().max(200, 'v.invalid').optional(), confirmEmail: email.optional() })
  .strict()
  .refine((v) => Boolean(v.password) || Boolean(v.confirmEmail), { message: 'v.passwordRequired', path: ['password'] });
