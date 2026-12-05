import { apiRequest, apiPatch } from "./api.js";

export const getProfile = () => apiRequest("/profile");
export const updateProfile = (body) => apiPatch("/profile", body);
