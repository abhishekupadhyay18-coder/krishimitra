import { describe, it, expect } from 'vitest';
import { sameName, normalizeName } from '../utils/names.js';
import { hasPermission, aiVisibility, PERMISSION_MATRIX } from '../utils/familyPermissions.js';
import { generateOtp, hashOtp, otpMatches, generateToken, hashToken } from '../utils/otp.js';
import { normalizeIndianMobile, toE164 } from '../../shared/phone.js';
import { passwordErrorCode, validatePassword } from '../../shared/password.js';
import { FAMILY_PERMISSION_VALUES } from '../../shared/farmConstants.js';

describe('names', () => {
  it('ignores case, spaces and dots when comparing', () => {
    expect(sameName('  Asha   DEVI ', 'asha devi')).toBe(true);
    expect(sameName('R. K. Singh', 'r k singh')).toBe(true);
    expect(sameName('R. K. Singh', 'rk singh')).toBe(false); // different spacing is a different name
    expect(sameName('Asha Devi', 'Asha Kumari')).toBe(false);
    expect(sameName('', '')).toBe(false);
  });
  it('handles Hindi names', () => {
    expect(sameName('आशा  देवी', 'आशा देवी')).toBe(true);
    expect(normalizeName('आशा देवी')).toBe('आशा देवी');
  });
});

describe('mobile numbers', () => {
  it('normalises common formats and rejects invalid ones', () => {
    expect(normalizeIndianMobile('9876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('+91 98765-43210')).toBe('9876543210');
    expect(normalizeIndianMobile('919876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('09876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('5876543210')).toBeNull();
    expect(normalizeIndianMobile('98765')).toBeNull();
    expect(normalizeIndianMobile('98765abcde')).toBeNull();
    expect(normalizeIndianMobile(undefined)).toBeNull();
    expect(toE164('9876543210')).toBe('+919876543210');
  });
});

describe('family permissions', () => {
  it('only grants what was granted, and ignores unknown permission names', () => {
    expect(hasPermission(['VIEW_FARM'], 'VIEW_FARM')).toBe(true);
    expect(hasPermission(['VIEW_FARM'], 'VIEW_EXPENSES')).toBe(false);
    expect(hasPermission([], 'ADD_WORK')).toBe(false);
    expect(hasPermission(undefined, 'ADD_WORK')).toBe(false);
    expect(hasPermission(['ADMIN'], 'ADMIN')).toBe(false);
  });
  it('the AI only sees data the person may see', () => {
    expect(aiVisibility(['VIEW_AI'])).toEqual({ farm: false, work: false, expenses: false });
    expect(aiVisibility(['VIEW_AI', 'VIEW_EXPENSES'])).toEqual({ farm: false, work: false, expenses: true });
    expect(aiVisibility(['VIEW_FARM'])).toEqual({ farm: true, work: true, expenses: false });
  });
  it('every permission has an entry in the matrix', () => {
    for (const p of FAMILY_PERMISSION_VALUES) expect(PERMISSION_MATRIX[p]).toBeDefined();
  });
});

describe('otp helpers', () => {
  it('generates 6-digit codes and hashes them per challenge', () => {
    for (let i = 0; i < 50; i += 1) expect(generateOtp()).toMatch(/^\d{6}$/);
    const h = hashOtp('123456', 'challenge-1', 'secret');
    expect(otpMatches('123456', 'challenge-1', 'secret', h)).toBe(true);
    expect(otpMatches('123457', 'challenge-1', 'secret', h)).toBe(false);
    expect(otpMatches('123456', 'challenge-2', 'secret', h)).toBe(false); // bound to the challenge
    expect(otpMatches('123456', 'challenge-1', 'other-secret', h)).toBe(false);
    expect(otpMatches('123456', 'challenge-1', 'secret', 'garbage')).toBe(false);
  });
  it('reset tokens are random and stored only as a hash', () => {
    const a = generateToken();
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(generateToken()).not.toBe(a);
    expect(hashToken(a)).not.toBe(a);
    expect(hashToken(a)).toBe(hashToken(a));
  });
});

describe('password rule (shared by web, server and mobile)', () => {
  it('requires 8 characters and at most 72 bytes', () => {
    expect(passwordErrorCode('1234567')).toBe('min');
    expect(passwordErrorCode('12345678')).toBeNull();
    expect(passwordErrorCode('a'.repeat(72))).toBeNull();
    expect(passwordErrorCode('a'.repeat(73))).toBe('max');
    expect(passwordErrorCode('अ'.repeat(25))).toBe('max'); // 75 bytes
    expect(passwordErrorCode(undefined)).toBe('min');
    expect(validatePassword('12345678')).toBeNull();
    expect(validatePassword('1')).toContain('at least 8');
  });
});
