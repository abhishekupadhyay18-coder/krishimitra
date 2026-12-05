import { apiRequest, apiPost } from './api.js';
import { toQuery } from './query.js';

export const startOtp = (mobile) => apiPost('/family-access/otp/start', { mobile });
export const verifyOtp = (challengeId, code) => apiPost('/family-access/otp/verify', { challengeId, code });
export const logout = () => apiPost('/family-access/logout');
export const me = () => apiRequest('/family-access/me');

const farm = (farmerId) => `/family-access/farms/${encodeURIComponent(farmerId)}`;
export const overview = (farmerId) => apiRequest(`${farm(farmerId)}/overview`);
export const expenses = (farmerId, filters) => apiRequest(`${farm(farmerId)}/expenses${toQuery(filters)}`);
export const workList = (farmerId, filters) => apiRequest(`${farm(farmerId)}/work-history${toQuery(filters)}`);
export const addWork = (farmerId, body) => apiPost(`${farm(farmerId)}/work-history`, body);
export const chat = (farmerId, messages, language) =>
  apiPost(`${farm(farmerId)}/ai/chat`, language ? { messages, language } : { messages });
