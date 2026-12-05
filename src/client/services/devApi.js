import { apiRequest } from "./api.js";

export const getHealth = () => apiRequest("/health");
export const getDemoData = () => apiRequest("/dev/demo-data");
