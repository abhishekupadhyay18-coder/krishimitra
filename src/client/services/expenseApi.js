import { apiRequest, apiPost, apiPatch } from "./api.js";
import { toQuery } from "./query.js";

export const list = (filters) => apiRequest(`/expenses${toQuery(filters)}`);
export const create = (body) => apiPost("/expenses", body);
export const update = (id, body) =>
  apiPatch(`/expenses/${encodeURIComponent(id)}`, body);
export const remove = (id) =>
  apiRequest(`/expenses/${encodeURIComponent(id)}`, { method: "DELETE" });
