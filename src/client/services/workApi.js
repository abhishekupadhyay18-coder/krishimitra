import { apiRequest, apiPost, apiPatch } from "./api.js";
import { toQuery } from "./query.js";

export const list = (filters) => apiRequest(`/work-history${toQuery(filters)}`);
export const create = (body) => apiPost("/work-history", body);
export const update = (id, body) =>
  apiPatch(`/work-history/${encodeURIComponent(id)}`, body);
export const remove = (id) =>
  apiRequest(`/work-history/${encodeURIComponent(id)}`, { method: "DELETE" });
