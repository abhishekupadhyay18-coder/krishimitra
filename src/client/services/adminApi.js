import { apiRequest, apiPost } from "./api.js";

export const getStats = () => apiRequest("/admin/stats");
export const getPending = () => apiRequest("/admin/farmers/pending");
export const getFarmer = (id) =>
  apiRequest(`/admin/farmers/${encodeURIComponent(id)}`);
export const approve = (id) =>
  apiPost(`/admin/farmers/${encodeURIComponent(id)}/approve`);
export const reject = (id, reason) =>
  apiPost(`/admin/farmers/${encodeURIComponent(id)}/reject`, { reason });
