import { apiRequest, apiPost } from './api.js';

export const register = (body) => apiPost('/auth/register', body);
export const login = (body) => apiPost('/auth/login', body);
export const google = (credential) => apiPost('/auth/google', { credential });
export const logout = () => apiPost('/auth/logout');
export const me = () => apiRequest('/auth/me');
export const changePassword = (currentPassword, newPassword) => apiPost('/auth/change-password', { currentPassword, newPassword });
