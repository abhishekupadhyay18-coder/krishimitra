import { apiRequest, apiPost } from "./api.js";

export const getStatus = () => apiRequest("/approval/status");
export const submit = () => apiPost("/approval/submit");
