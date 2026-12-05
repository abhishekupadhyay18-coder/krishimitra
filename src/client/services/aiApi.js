import { apiPost, apiUpload } from "./api.js";

/** @param {{role: 'user'|'assistant', content: string}[]} messages */
export const chat = (messages, language) =>
  apiPost("/ai/chat", language ? { messages, language } : { messages });
export const cropScan = (formData) => apiUpload("/ai/crop-scan", formData);
