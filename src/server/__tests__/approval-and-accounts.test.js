import { describe, it, expect } from 'vitest';
import { deriveApplicationState } from '../utils/applicationState.js';
import { isProfileComplete, toPublicUser } from '../utils/serializers.js';
import { createStateAdminSchema, resetAdminPasswordSchema, deleteAccountSchema } from '../validators/account.schemas.js';
import { fieldMessage } from '../middleware/validate.js';

const fieldsOf = (schema, body) => {
  const r = schema.safeParse(body);
  if (r.success) return null;
  const f = {};
  for (const i of r.error.issues) f[i.path.join('.') || '_'] ??= fieldMessage(i);
  return f;
};

describe('approval state shown to the farmer', () => {
  it('maps the database status and latest record to DRAFT / PENDING / REJECTED / APPROVED', () => {
    expect(deriveApplicationState('PENDING', null)).toBe('DRAFT'); // registered, nothing submitted yet
    expect(deriveApplicationState('PENDING', { status: 'PENDING' })).toBe('PENDING');
    expect(deriveApplicationState('PENDING', { status: 'REJECTED' })).toBe('DRAFT');
    expect(deriveApplicationState('REJECTED', { status: 'REJECTED' })).toBe('REJECTED');
    expect(deriveApplicationState('APPROVED', { status: 'APPROVED' })).toBe('APPROVED');
    expect(deriveApplicationState('APPROVED', null)).toBe('APPROVED');
  });
  it('a profile needs mobile, state, district and land size before it can be submitted', () => {
    const full = { mobile: '9876543210', state: 'Bihar', district: 'Patna', landSize: 1 };
    expect(isProfileComplete(full)).toBe(true);
    for (const key of Object.keys(full)) expect(isProfileComplete({ ...full, [key]: null })).toBe(false);
  });
});

describe('what the API returns about a user', () => {
  it('never includes the password hash, Google id, token version or other secrets', () => {
    const row = {
      id: 'u1', name: 'Asha', email: 'a@b.com', mobile: '9876543210', state: 'Bihar', district: 'Patna', landSize: '2.50',
      role: 'FARMER', approvalStatus: 'PENDING', authProvider: 'LOCAL', createdAt: new Date(),
      passwordHash: '$2a$12$secret', googleId: 'g-123', tokenVersion: 7, isDemo: false, updatedAt: new Date(),
    };
    const json = JSON.stringify(toPublicUser(row));
    for (const secret of ['passwordHash', 'secret', 'googleId', 'g-123', 'tokenVersion', 'isDemo']) expect(json).not.toContain(secret);
    expect(toPublicUser(row).landSize).toBe(2.5);
  });
});

describe('Super Admin and account deletion inputs', () => {
  const good = { name: 'UP Admin', email: 'Admin@Example.com', state: 'Uttar Pradesh', password: 'longenough1' };
  it('creating a State Admin needs a real state and a strong password; email is lower-cased', () => {
    expect(createStateAdminSchema.parse(good).email).toBe('admin@example.com');
    expect(fieldsOf(createStateAdminSchema, { ...good, state: 'Atlantis' }).state).toBe('v.state');
    expect(fieldsOf(createStateAdminSchema, { ...good, password: 'short' }).password).toBe('v.passwordMin');
    expect(createStateAdminSchema.safeParse({ ...good, role: 'SUPER_ADMIN' }).success).toBe(false); // no role escalation
  });
  it('resetting an admin password uses the same rule', () => {
    expect(resetAdminPasswordSchema.safeParse({ newPassword: 'longenough1' }).success).toBe(true);
    expect(fieldsOf(resetAdminPasswordSchema, { newPassword: 'x' }).newPassword).toBe('v.passwordMin');
  });
  it('account deletion needs a password or the typed email', () => {
    expect(deleteAccountSchema.safeParse({ password: 'whatever' }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirmEmail: 'A@B.com' }).data.confirmEmail).toBe('a@b.com');
    expect(fieldsOf(deleteAccountSchema, {}).password).toBe('v.passwordRequired');
    expect(deleteAccountSchema.safeParse({ password: 'x', userId: 'someone-else' }).success).toBe(false);
  });
});
