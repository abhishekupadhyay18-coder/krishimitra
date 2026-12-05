import { apiRequest } from "./api.js";

export const get = () => apiRequest("/weather");
