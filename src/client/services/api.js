async function send(path, options) {
  let res;
  try {
    res = await fetch(`/api${path}`, { credentials: 'include', ...options });
  } catch {
    throw Object.assign(new Error('Unable to reach the server. Please check your connection.'), { code: 'NETWORK_ERROR' });
  }
  let body = null;
  try {
    body = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok || body?.success === false) {
    const err = new Error(body?.error?.message || 'Request failed');
    err.status = res.status;
    err.code = body?.error?.code;
    err.fields = body?.error?.fields;
    err.detail = body?.error?.detail;
    throw err;
  }
  return body;
}

/**
 * Central API client. All requests go through /api (Vite proxies it in development).
 * A mobile app only needs to change this one base path and add the Bearer token header.
 */
export const apiRequest = (path, options = {}) =>
  send(path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });

export const apiPost = (path, body) => apiRequest(path, { method: 'POST', body: JSON.stringify(body ?? {}) });
export const apiPatch = (path, body) => apiRequest(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) });

/** Multipart upload (the browser sets the Content-Type boundary itself). */
export const apiUpload = (path, formData) => send(path, { method: 'POST', body: formData });
