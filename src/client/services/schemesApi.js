import { apiRequest } from "./api.js";

export const list = () => apiRequest("/schemes");
