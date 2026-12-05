import { describe, it, expect } from 'vitest';
import { fieldMessage } from '../middleware/validate.js';
import { registerSchema, loginSchema, profileUpdateSchema } from '../validators/schemas.js';
import {
  recoverStartSchema, recoverResetSchema, otpVerifySchema, familyOtpStartSchema, changePasswordSchema,
} from '../validators/account.schemas.js';
import { expenseCreateSchema, workCreateSchema, familyCreateSchema, familyUpdateSchema } from '../validators/farm.schemas.js';

/** What the client would receive in `error.fields`. */
function fieldsOf(schema, body) {
  const result = schema.safeParse(body);
  if (result.success) return null;
  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_';
    if (!fields[key]) fields[key] = fieldMessage(issue);
  }
  return fields;
}

const goodFarmer = { name: 'Asha Devi', mobile: '9876543210', email: 'Asha@Example.com', state: 'Uttar Pradesh', district: 'Prayagraj', landSize: '2.5', password: 'longenough1' };

describe('server validation errors are translation keys', () => {
  it('registration: every bad field returns a v.* key (never English text)', () => {
    const f = fieldsOf(registerSchema, { name: 'A', mobile: '123', email: 'nope', state: 'Mars', district: '', landSize: '-1', password: 'short' });
    expect(f).toEqual({
      name: 'v.name', mobile: 'v.mobile', email: 'v.email', state: 'v.state',
      district: 'v.district', landSize: 'v.landSizePositive', password: 'v.passwordMin',
    });
  });

  it('missing fields become v.required', () => {
    const f = fieldsOf(registerSchema, {});
    expect(f.name).toBe('v.required');
    expect(f.email).toBe('v.required');
  });

  it('a valid registration passes and the email is lower-cased', () => {
    const r = registerSchema.safeParse(goodFarmer);
    expect(r.success).toBe(true);
    expect(r.data.email).toBe('asha@example.com');
    expect(r.data.landSize).toBe(2.5);
  });

  it('passwords are limited by BYTES (bcrypt reads 72 bytes)', () => {
    expect(fieldsOf(registerSchema, { ...goodFarmer, password: 'a'.repeat(73) }).password).toBe('v.passwordMax');
    expect(fieldsOf(registerSchema, { ...goodFarmer, password: 'अ'.repeat(30) }).password).toBe('v.passwordMax'); // 30 chars = 90 bytes
    expect(fieldsOf(registerSchema, { ...goodFarmer, password: 'a'.repeat(72) })).toBeNull();
  });

  it('login and profile messages are keys too', () => {
    expect(fieldsOf(loginSchema, { email: 'x', password: '' })).toEqual({ email: 'v.email', password: 'v.passwordRequired' });
    expect(fieldsOf(profileUpdateSchema, { mobile: '1' }).mobile).toBe('v.mobile');
    expect(fieldsOf(profileUpdateSchema, { preferredLanguage: 'xx' }).preferredLanguage).toBe('v.invalid');
  });

  it('farm records use keys', () => {
    expect(fieldsOf(expenseCreateSchema, { type: 'EXPENSE', category: 'Nope', amount: 10, date: '2026-10-01' }).category).toBe('v.category');
    expect(fieldsOf(expenseCreateSchema, { type: 'INCOME', category: 'Seeds', amount: 10, date: '2026-10-01' }).category).toBe('v.category');
    expect(fieldsOf(expenseCreateSchema, { type: 'EXPENSE', category: 'Seeds', amount: 0, date: '2026-10-01' }).amount).toBe('v.amount');
    expect(fieldsOf(expenseCreateSchema, { type: 'EXPENSE', category: 'Seeds', amount: 1.234, date: '2026-10-01' }).amount).toBe('v.amountDecimals');
    expect(fieldsOf(expenseCreateSchema, { type: 'EXPENSE', category: 'Seeds', amount: 5, date: '2026-02-31' }).date).toBe('v.date');
    expect(fieldsOf(workCreateSchema, { date: '2026-10-01', workType: 'Dancing', description: 'x' })).toEqual({ workType: 'v.workType', description: 'v.description' });
    expect(fieldsOf(familyUpdateSchema, {})._).toBe('v.nothingToUpdate');
  });
});

describe('family contact', () => {
  const base = { name: 'Ramesh', relationship: 'Son', permissions: ['VIEW_FARM'] };
  it('stores a mobile as 10 digits so the member can sign in with an OTP', () => {
    expect(familyCreateSchema.parse({ ...base, mobileOrEmail: '+91 98765 43210' }).mobileOrEmail).toBe('9876543210');
    expect(familyCreateSchema.parse({ ...base, mobileOrEmail: '09876543210' }).mobileOrEmail).toBe('9876543210');
  });
  it('keeps an email lower-cased and rejects junk', () => {
    expect(familyCreateSchema.parse({ ...base, mobileOrEmail: 'Son@Example.com' }).mobileOrEmail).toBe('son@example.com');
    expect(fieldsOf(familyCreateSchema, { ...base, mobileOrEmail: '12345' }).mobileOrEmail).toBe('v.contact');
  });
  it('rejects unknown permissions', () => {
    expect(fieldsOf(familyCreateSchema, { ...base, mobileOrEmail: '9876543210', permissions: ['DELETE_EVERYTHING'] })).not.toBeNull();
  });
});

describe('account recovery inputs', () => {
  it('accepts { email } or { name, mobile } and normalises the mobile', () => {
    expect(recoverStartSchema.parse({ email: 'A@B.com' })).toEqual({ email: 'a@b.com' });
    expect(recoverStartSchema.parse({ name: 'Asha Devi', mobile: '+91 98765-43210' })).toEqual({ name: 'Asha Devi', mobile: '9876543210' });
  });
  it('rejects mixing both ways, or incomplete details', () => {
    expect(recoverStartSchema.safeParse({ email: 'a@b.com', name: 'Asha' }).success).toBe(false);
    expect(fieldsOf(recoverStartSchema, { name: 'Asha Devi', mobile: '12' }).mobile).toBe('v.mobile');
    expect(fieldsOf(recoverStartSchema, { mobile: '9876543210' }).name).toBe('v.name');
    expect(recoverStartSchema.safeParse({}).success).toBe(false);
  });
  it('verify needs a uuid and exactly six digits', () => {
    const id = '123e4567-e89b-42d3-a456-426614174000';
    expect(otpVerifySchema.safeParse({ challengeId: id, code: '123456' }).success).toBe(true);
    expect(fieldsOf(otpVerifySchema, { challengeId: id, code: '12345' }).code).toBe('v.otp');
    expect(fieldsOf(otpVerifySchema, { challengeId: id, code: 'abcdef' }).code).toBe('v.otp');
    expect(fieldsOf(otpVerifySchema, { challengeId: 'nope', code: '123456' }).challengeId).toBe('v.invalid');
  });
  it('reset needs a 64-hex token and a valid new password', () => {
    expect(recoverResetSchema.safeParse({ resetToken: 'a'.repeat(64), newPassword: 'longenough1' }).success).toBe(true);
    expect(fieldsOf(recoverResetSchema, { resetToken: 'short', newPassword: 'x' })).toEqual({ resetToken: 'v.invalid', newPassword: 'v.passwordMin' });
  });
  it('family OTP start normalises the mobile', () => {
    expect(familyOtpStartSchema.parse({ mobile: '098765 43210' })).toEqual({ mobile: '9876543210' });
    expect(fieldsOf(familyOtpStartSchema, { mobile: 'abc' }).mobile).toBe('v.mobile');
  });
  it('change password enforces the shared rule and rejects extra fields', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: 'longenough1' }).success).toBe(true);
    expect(fieldsOf(changePasswordSchema, { currentPassword: '', newPassword: 'short' })).toEqual({ currentPassword: 'v.passwordRequired', newPassword: 'v.passwordMin' });
    expect(changePasswordSchema.safeParse({ currentPassword: 'a', newPassword: 'longenough1', role: 'ADMIN' }).success).toBe(false);
  });
});
