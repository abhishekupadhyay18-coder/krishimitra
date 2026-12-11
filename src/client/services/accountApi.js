import { apiPost } from './api.js';

/** Permanently deletes the signed-in farmer's account. Send the password, or confirmEmail for accounts without one. */
export const deleteAccount = (body) => apiPost('/account/delete', body);
