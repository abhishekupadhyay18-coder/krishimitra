import { z } from 'zod';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  WORK_TYPES,
  FAMILY_PERMISSION_VALUES,
} from '../../shared/farmConstants.js';
import { MOBILE_RE, normalizeIndianMobile } from '../../shared/phone.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Messages are translation KEYS ("v.*"); see middleware/validate.js.
// Dates are date-only (YYYY-MM-DD), stored at UTC midnight so they never shift with time zones.
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'v.date')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  }, 'v.date')
  .transform((v) => new Date(`${v}T00:00:00.000Z`));

const amount = z.coerce
  .number({ invalid_type_error: 'v.amount' })
  .positive('v.amount')
  .max(1_000_000_000, 'v.amountLarge')
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'v.amountDecimals');

const emptyToUndefined = (v) => (v === '' ? undefined : v);
const nonEmpty = (o) => Object.keys(o).length > 0;

// ---------- Income / Expense ----------
const expenseBase = z
  .object({
    type: z.enum(['INCOME', 'EXPENSE']),
    category: z.string().trim().min(1, 'v.category').max(50, 'v.category'),
    amount,
    description: z.string().trim().max(300, 'v.invalid').optional(),
    date: dateOnly,
  })
  .strict();

export const expenseCreateSchema = expenseBase.superRefine((v, ctx) => {
  const allowed = v.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!allowed.includes(v.category)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['category'], message: 'v.category' });
  }
});

export const expenseUpdateSchema = expenseBase.partial().refine(nonEmpty, 'v.nothingToUpdate');

export const expenseQuerySchema = z.object({
  from: z.preprocess(emptyToUndefined, dateOnly.optional()),
  to: z.preprocess(emptyToUndefined, dateOnly.optional()),
  type: z.preprocess(emptyToUndefined, z.enum(['INCOME', 'EXPENSE']).optional()),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(500).optional()),
});

// ---------- Work history ----------
const workBase = z
  .object({
    date: dateOnly,
    workType: z.enum(WORK_TYPES, { errorMap: () => ({ message: 'v.workType' }) }),
    description: z.string().trim().min(2, 'v.description').max(500, 'v.description'),
    notes: z.string().trim().max(1000, 'v.invalid').optional(),
  })
  .strict();

export const workCreateSchema = workBase;
export const workUpdateSchema = workBase.partial().refine(nonEmpty, 'v.nothingToUpdate');

export const workQuerySchema = z.object({
  from: z.preprocess(emptyToUndefined, dateOnly.optional()),
  to: z.preprocess(emptyToUndefined, dateOnly.optional()),
  workType: z.preprocess(emptyToUndefined, z.enum(WORK_TYPES).optional()),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(500).optional()),
});

// ---------- Family members ----------
// A mobile number is saved as 10 digits (so the member can sign in with an OTP); an email is kept lower-case.
const contact = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'v.contact')
  .transform((v) => (EMAIL_RE.test(v) ? v : normalizeIndianMobile(v) ?? v))
  .refine((v) => EMAIL_RE.test(v) || MOBILE_RE.test(v), 'v.contact');

const familyBase = z
  .object({
    name: z.string().trim().min(2, 'v.familyName').max(100, 'v.familyName'),
    relationship: z.string().trim().min(2, 'v.relationship').max(50, 'v.relationship'),
    mobileOrEmail: contact,
    permissions: z.array(z.enum(FAMILY_PERMISSION_VALUES)).max(FAMILY_PERMISSION_VALUES.length).default([]),
  })
  .strict();

export const familyCreateSchema = familyBase;
export const familyUpdateSchema = familyBase.partial().refine(nonEmpty, 'v.nothingToUpdate');
