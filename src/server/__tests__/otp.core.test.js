import { describe, it, expect } from 'vitest';
import { createOtpService, MAX_ATTEMPTS, MAX_SENDS_PER_HOUR, OTP_TTL_MS, RESEND_COOLDOWN_MS, RESET_TTL_MS } from '../services/otp.core.js';

const SECRET = 'test-secret-test-secret-test-secret';

/** Minimal in-memory stand-in for the parts of Prisma that otp.core.js uses. */
function makeFakeDb() {
  const challenges = [];
  const users = [{ id: 'user-1', email: 'farmer@example.com', passwordHash: 'old-hash', tokenVersion: 0 }];

  const cmp = (actual, ops) => {
    const value = actual instanceof Date ? actual.getTime() : actual;
    return Object.entries(ops).every(([op, raw]) => {
      const limit = raw instanceof Date ? raw.getTime() : raw;
      if (op === 'lt') return value < limit;
      if (op === 'gt') return value > limit;
      if (op === 'gte') return value >= limit;
      if (op === 'lte') return value <= limit;
      if (op === 'not') return value !== limit;
      throw new Error(`fake db: unsupported operator ${op}`);
    });
  };
  const matches = (row, where = {}) =>
    Object.entries(where).every(([key, expected]) => {
      const actual = row[key];
      if (expected !== null && typeof expected === 'object' && !(expected instanceof Date)) return cmp(actual, expected);
      return (actual ?? null) === (expected ?? null);
    });
  const apply = (row, data) => {
    for (const [key, value] of Object.entries(data)) {
      if (value && typeof value === 'object' && !(value instanceof Date) && 'increment' in value) row[key] = (row[key] ?? 0) + value.increment;
      else row[key] = value;
    }
  };

  const db = {
    _challenges: challenges,
    _users: users,
    otpChallenge: {
      create: async ({ data }) => { const row = { attempts: 0, verifiedAt: null, consumedAt: null, resetTokenHash: null, resetExpiresAt: null, userId: null, createdAt: new Date(db._now()), ...data }; challenges.push(row); return row; },
      findFirst: async ({ where, orderBy }) => {
        const rows = challenges.filter((r) => matches(r, where));
        if (orderBy?.createdAt === 'desc') rows.sort((a, b) => b.createdAt - a.createdAt);
        return rows[0] ?? null;
      },
      findUnique: async ({ where }) => challenges.find((r) => matches(r, where)) ?? null,
      count: async ({ where }) => challenges.filter((r) => matches(r, where)).length,
      updateMany: async ({ where, data }) => { const rows = challenges.filter((r) => matches(r, where)); rows.forEach((r) => apply(r, data)); return { count: rows.length }; },
      deleteMany: async ({ where }) => { let n = 0; for (let i = challenges.length - 1; i >= 0; i -= 1) if (matches(challenges[i], where)) { challenges.splice(i, 1); n += 1; } return { count: n }; },
    },
    user: {
      findUnique: async ({ where }) => users.find((u) => matches(u, where)) ?? null,
      update: async ({ where, data }) => { const u = users.find((x) => matches(x, where)); apply(u, data); return u; },
    },
    $transaction: async (fn) => fn(db),
    _now: () => 0,
  };
  return db;
}

function setup() {
  const db = makeFakeDb();
  const clock = { ms: Date.UTC(2026, 9, 11, 10, 0, 0) };
  db._now = () => clock.ms;
  const sent = [];
  let counter = 0;
  const service = createOtpService({
    db,
    secret: SECRET,
    now: () => new Date(clock.ms),
    makeId: () => `id-${(counter += 1)}`,
    sendSms: async (msg) => { sent.push(msg); },
  });
  const codeOf = (i = sent.length - 1) => sent[i].template.vars.code;
  const issueRecovery = () => service.issue({ purpose: 'ACCOUNT_RECOVERY', mobile: '9876543210', userId: 'user-1', smsBody: (c) => `code ${c}` });
  return { db, clock, sent, service, codeOf, issueRecovery };
}

describe('issuing a code', () => {
  it('stores only a hash, never the code, and texts the code to a +91 number', async () => {
    const { db, sent, issueRecovery, codeOf } = setup();
    const res = await issueRecovery();
    expect(res.challengeId).toBe('id-1');
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('+919876543210');
    expect(JSON.stringify(db._challenges)).not.toContain(codeOf());
    expect(codeOf()).toMatch(/^\d{6}$/);
  });

  it('returns the same challenge (and sends nothing) when asked again within the cooldown', async () => {
    const { sent, issueRecovery } = setup();
    const first = await issueRecovery();
    const again = await issueRecovery();
    expect(again.challengeId).toBe(first.challengeId);
    expect(sent).toHaveLength(1);
  });

  it('stops sending after the hourly limit and returns a decoy instead', async () => {
    const { clock, sent, db, issueRecovery } = setup();
    for (let i = 0; i < MAX_SENDS_PER_HOUR; i += 1) {
      await issueRecovery();
      clock.ms += RESEND_COOLDOWN_MS + 1000;
    }
    expect(sent).toHaveLength(MAX_SENDS_PER_HOUR);
    const stored = db._challenges.length;
    const extra = await issueRecovery();
    expect(sent).toHaveLength(MAX_SENDS_PER_HOUR);
    expect(db._challenges.length).toBe(stored);
    expect(extra.challengeId).toBeTruthy();
  });

  it('still answers normally when the SMS provider fails (no account probing)', async () => {
    const db = makeFakeDb();
    const service = createOtpService({ db, secret: SECRET, sendSms: async () => { throw new Error('provider down'); } });
    const res = await service.issue({ purpose: 'ACCOUNT_RECOVERY', mobile: '9876543210', userId: 'user-1', smsBody: () => 'x' });
    expect(res.challengeId).toBeTruthy();
  });
});

describe('verifying a recovery code', () => {
  it('accepts the right code once and returns a reset token plus the login email', async () => {
    const { service, issueRecovery, codeOf } = setup();
    const { challengeId } = await issueRecovery();
    const out = await service.verifyRecovery({ challengeId, code: codeOf() });
    expect(out.email).toBe('farmer@example.com');
    expect(out.resetToken).toMatch(/^[a-f0-9]{64}$/);
    await expect(service.verifyRecovery({ challengeId, code: codeOf() })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });

  it('rejects a wrong code', async () => {
    const { service, issueRecovery } = setup();
    const { challengeId } = await issueRecovery();
    await expect(service.verifyRecovery({ challengeId, code: '000000' })).rejects.toMatchObject({ code: 'INVALID_OTP', status: 400 });
  });

  it('locks the challenge after too many wrong guesses, even for the right code', async () => {
    const { service, issueRecovery, codeOf } = setup();
    const { challengeId } = await issueRecovery();
    const wrong = codeOf() === '111111' ? '222222' : '111111';
    for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
      await expect(service.verifyRecovery({ challengeId, code: wrong })).rejects.toMatchObject({ code: 'INVALID_OTP' });
    }
    await expect(service.verifyRecovery({ challengeId, code: codeOf() })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });

  it('rejects an expired code', async () => {
    const { service, clock, issueRecovery, codeOf } = setup();
    const { challengeId } = await issueRecovery();
    clock.ms += OTP_TTL_MS + 1000;
    await expect(service.verifyRecovery({ challengeId, code: codeOf() })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });

  it('rejects an id that was never issued (decoy)', async () => {
    const { service } = setup();
    const decoy = service.decoy();
    await expect(service.verifyRecovery({ challengeId: decoy.challengeId, code: '123456' })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });

  it('does not let a recovery code be used for family login (purpose mismatch)', async () => {
    const { service, issueRecovery, codeOf } = setup();
    const { challengeId } = await issueRecovery();
    await expect(service.verifyLogin({ challengeId, code: codeOf() })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });
});

describe('resetting the password', () => {
  it('changes the hash once, bumps tokenVersion, and clears other challenges', async () => {
    const { service, db, issueRecovery, codeOf, clock } = setup();
    const { challengeId } = await issueRecovery();
    clock.ms += RESEND_COOLDOWN_MS + 1000;
    await issueRecovery(); // a second, newer challenge for the same user
    const { resetToken } = await service.verifyRecovery({ challengeId, code: codeOf(0) });
    await service.resetPassword({ resetToken, passwordHash: 'new-hash' });
    expect(db._users[0].passwordHash).toBe('new-hash');
    expect(db._users[0].tokenVersion).toBe(1);
    expect(db._challenges.filter((c) => c.userId === 'user-1')).toHaveLength(1);
    await expect(service.resetPassword({ resetToken, passwordHash: 'another' })).rejects.toMatchObject({ code: 'INVALID_RESET_TOKEN' });
    expect(db._users[0].passwordHash).toBe('new-hash');
  });

  it('rejects an expired reset token and an unknown one', async () => {
    const { service, db, clock, issueRecovery, codeOf } = setup();
    const { challengeId } = await issueRecovery();
    const { resetToken } = await service.verifyRecovery({ challengeId, code: codeOf() });
    clock.ms += RESET_TTL_MS + 1000;
    await expect(service.resetPassword({ resetToken, passwordHash: 'x' })).rejects.toMatchObject({ code: 'INVALID_RESET_TOKEN' });
    await expect(service.resetPassword({ resetToken: 'f'.repeat(64), passwordHash: 'x' })).rejects.toMatchObject({ code: 'INVALID_RESET_TOKEN' });
    expect(db._users[0].passwordHash).toBe('old-hash');
  });
});

describe('family login code', () => {
  it('proves the mobile number once', async () => {
    const { service, sent, codeOf } = setup();
    const { challengeId } = await service.issue({ purpose: 'FAMILY_LOGIN', mobile: '9123456789', smsBody: (c) => c });
    expect(sent[0].to).toBe('+919123456789');
    expect(await service.verifyLogin({ challengeId, code: codeOf() })).toEqual({ mobile: '9123456789' });
    await expect(service.verifyLogin({ challengeId, code: codeOf() })).rejects.toMatchObject({ code: 'INVALID_OTP' });
  });
});
