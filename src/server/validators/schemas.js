import { z } from 'zod';
import { INDIAN_STATES } from '../../shared/states.js';
import { passwordErrorCode } from '../../shared/password.js';
import { LANGUAGE_CODES } from '../../shared/i18n/languages.js';

// Every message below is a translation KEY ("v.*"): the server sends the key and the app shows it in the
// farmer's language (see middleware/validate.js and src/shared/i18n).
export const email = z.string().trim().toLowerCase().email('v.email').max(254, 'v.email');
export const name = z.string().trim().min(2, 'v.name').max(100, 'v.name');
export const mobile = z.string().trim().regex(/^[6-9]\d{9}$/, 'v.mobile');
export const state = z.enum(INDIAN_STATES, { errorMap: () => ({ message: 'v.state' }) });
const district = z.string().trim().min(2, 'v.district').max(100, 'v.district');
const landSize = z.coerce
  .number({ invalid_type_error: 'v.required' })
  .positive('v.landSizePositive')
  .max(100000, 'v.landSizeLarge');

export const password = z.string().superRefine((value, ctx) => {
  const code = passwordErrorCode(value);
  if (code) ctx.addIssue({ code: z.ZodIssueCode.custom, message: code === 'min' ? 'v.passwordMin' : 'v.passwordMax' });
});

export const registerSchema = z.object({ name, mobile, email, state, district, landSize, password });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'v.passwordRequired').max(200, 'v.invalid'),
  rememberMe: z.boolean().optional().default(false),
  portal: z.enum(['farmer', 'admin']).default('farmer'),
});

export const googleSchema = z.object({ credential: z.string().min(10).max(4096) });

const optionalText = (max) => z.string().trim().max(max, 'v.invalid').optional();

export const profileUpdateSchema = z
  .object({
    name: name.optional(),
    mobile: mobile.optional(),
    state: state.optional(),
    district: district.optional(),
    landSize: landSize.optional(),
    village: optionalText(100),
    farmName: optionalText(100),
    farmLocation: optionalText(200),
    soilType: optionalText(100),
    irrigationSource: optionalText(100),
    currentCrop: optionalText(100),
    cropStage: optionalText(100),
    preferredLanguage: z.enum(LANGUAGE_CODES).optional(),
  })
  .strict();

export const rejectSchema = z.object({
  reason: z.string().trim().min(5, 'v.reason').max(500, 'v.reason'),
});
