/** Send a success envelope: { success: true, data } */
export function ok(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

/** Send an error envelope: { success: false, error: { code, message, ...extra } } */
export function fail(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}