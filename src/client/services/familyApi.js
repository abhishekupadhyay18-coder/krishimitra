import { apiRequest, apiPost, apiPatch } from "./api.js";

export const list = () => apiRequest("/family");
export const create = (body) => apiPost("/family", body);
export const update = (id, body) =>
  apiPatch(`/family/${encodeURIComponent(id)}`, body);
export const remove = (id) =>
  apiRequest(`/family/${encodeURIComponent(id)}`, { method: "DELETE" });
