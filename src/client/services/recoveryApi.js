import { apiPost } from './api.js';

/** Step 1: { email } or { name, mobile }. Returns { challengeId, expiresInSeconds, resendAfterSeconds }. */
export const start = (body) => apiPost('/auth/recover/start', body);
/** Step 2: returns { resetToken, email }. */
export const verify = (challengeId, code) => apiPost('/auth/recover/verify', { challengeId, code });
/** Step 3: sets the new password. */
export const reset = (resetToken, newPassword) => apiPost('/auth/recover/reset', { resetToken, newPassword });
