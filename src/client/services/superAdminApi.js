import { apiRequest, apiPost } from './api.js';

export const overview = () => apiRequest('/super/overview');
export const listAdmins = () => apiRequest('/super/state-admins');
export const createAdmin = (body) => apiPost('/super/state-admins', body);
export const resetAdminPassword = (id, newPassword) => apiPost(`/super/state-admins/${encodeURIComponent(id)}/reset-password`, { newPassword });
export const removeAdmin = (id) => apiRequest(`/super/state-admins/${encodeURIComponent(id)}`, { method: 'DELETE' });
