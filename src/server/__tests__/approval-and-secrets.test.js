import { describe, it, expect } from 'vitest';
import { deriveApplicationState } from '../utils/applicationState.js';
import { isProfileComplete, toPublicUser } from '../utils/serializers.js';
import { createStateAdminSchema, resetAdminPasswordSchema, deleteAccountSchema } from '../validators/account.schemas.js';
import { fieldMessage } from '../middleware/validate.js';

const fields = (schema, body) => {
  const r = schema.safeParse(body);
  if (r.success) return null;
  const out = {};
  for (const i of r.error.issues) out[i.path.join('.') || '_'] ??= fieldMessage(i);
  return out;
};

describe('approval state (decided by the database values, never by the client)', () => {
  it('maps database status and the latest record to what the farmer sees', () => {
    expect(deriveApplicationState('APPROVED', null)).toBe('APPROVED');
    expect(deriveApplicationState('REJECTED', { status: 'REJECTED' })).toBe('REJECTED');
    expect(deriveApplicationState('PENDING', { status: 'PENDING' })).toBe('PENDING');
    expect(deriveApplicationState('PENDING', null)).toBe('DRAFT');
    expect(deriveApplicationState('PENDING', { status: 'REJECTED' })).toBe('DRAFT');
  });
  it('a profile is complete only with mobile, state, district and land size', () => {
    const full = { mobile: '9876543210', state: 'Bihar', district: 'Patna', landSize: 1 };
    expect(isProfileComplete(full)).toBe(true);
    for (const key of Object.keys(full)) expect(isProfileComplete({ ...full, [key]: null })).toBe(false);
  });
});

describe('responses never contain secrets', () => {
  it('toPublicUser leaves out the password hash, Google id and token version', () => {
    const row = { id: 'u', name: 'A', email: 'a@b.com', mobile: null, state: null, district: null, landSize: null, role: 'FARMER',
      approvalStatus: 'PENDING', authProvider: 'LOCAL', createdAt: new Date(), passwordHash: '$2a$12$secret', googleId: 'g-123', tokenVersion: 7 };
    const text = JSON.stringify(toPublicUser(row));
    expect(text).not.toContain('secret');
    expect(text).not.toContain('g-123');
    expect(text).not.toContain('tokenVersion');
    expect(text).not.toContain('passwordHash');
  });
});

describe('Super Admin and account deletion inputs', () => {
  const good = { name: 'Admin One', email: 'Admin@Example.com', state: 'Punjab', password: 'longenough1' };
  it('creating a State Admin needs a real state and a strong password', () => {
    const r = createStateAdminSchema.safeParse(good);
    expect(r.success).toBe(true);
    expect(r.data.email).toBe('admin@example.com');
    expect(fields(createStateAdminSchema, { ...good, state: 'Mars', password: 'short' })).toEqual({ state: 'v.state', password: 'v.passwordMin' });
    expect(createStateAdminSchema.safeParse({ ...good, role: 'SUPER_ADMIN' }).success).toBe(false);
  });
  it('resetting a password uses the shared rule', () => {
    expect(resetAdminPasswordSchema.safeParse({ newPassword: 'longenough1' }).success).toBe(true);
    expect(fields(resetAdminPasswordSchema, { newPassword: '1' }).newPassword).toBe('v.passwordMin');
  });
  it('deleting an account needs a password or the typed email', () => {
    expect(deleteAccountSchema.safeParse({ password: 'x' }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirmEmail: 'a@b.com' }).success).toBe(true);
    expect(fields(deleteAccountSchema, {}).password).toBe('v.passwordRequired');
    expect(deleteAccountSchema.safeParse({ password: 'x', userId: 'someone-else' }).success).toBe(false);
  });
});
